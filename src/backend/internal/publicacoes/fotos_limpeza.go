package publicacoes

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
)

const LimiteLoteLimpezaFotos = 20

type ResultadoLimpezaFotos struct {
	Encontradas int
	Concluidas  int
	Ignoradas   int
	Falhas      int
}

// listarLimpezasProntas consulta apenas um lote
// de pendências disponíveis para processamento.
func (r *RepositorioPostgres) listarLimpezasProntas(
	ctx context.Context,
) ([]string, error) {
	rows, err := r.db.Query(ctx, `
		SELECT caminho_storage
		FROM public.publicacao_foto_limpeza
		WHERE tentar_apos <= NOW()
		ORDER BY tentar_apos, criado_em, caminho_storage
		LIMIT $1
	`, LimiteLoteLimpezaFotos)

	if err != nil {
		return nil, fmt.Errorf(
			"consultar pendências de fotos: %w", err,
		)
	}

	defer rows.Close()

	caminhos := make([]string, 0)

	for rows.Next() {
		var caminho string

		if err := rows.Scan(&caminho); err != nil {
			return nil, err
		}

		caminhos = append(caminhos, caminho)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return caminhos, nil
}

// QuantidadeLimpezasProntas retorna o tamanho
// do primeiro lote, sem modificar o banco.
func (r *RepositorioPostgres) QuantidadeLimpezasProntas(
	ctx context.Context,
) (int, error) {
	caminhos, err := r.listarLimpezasProntas(ctx)

	if err != nil {
		return 0, err
	}

	return len(caminhos), nil
}

// ProcessarLimpezasPendentes tenta remover os arquivos
// já registrados na fila persistente.
func (s *ServicoFotos) ProcessarLimpezasPendentes(
	ctx context.Context,
) (ResultadoLimpezaFotos, error) {
	var resultado ResultadoLimpezaFotos

	caminhos, err := s.repositorio.listarLimpezasProntas(ctx)

	if err != nil {
		return resultado, err
	}

	resultado.Encontradas = len(caminhos)

	var falhas error

	for _, caminho := range caminhos {
		if err := ctx.Err(); err != nil {
			return resultado, errors.Join(falhas, err)
		}

		ctxFoto, cancelar := context.WithTimeout(
			ctx,
			40*time.Second,
		)

		concluida, err := s.processarLimpezaFoto(
			ctxFoto,
			caminho,
		)

		cancelar()

		switch {
		case err != nil:
			resultado.Falhas++

			falhas = errors.Join(falhas, err)

		case concluida:
			resultado.Concluidas++

		default:
			resultado.Ignoradas++
		}
	}

	return resultado, falhas
}

// processarLimpezaFoto obtém um bloqueio exclusivo
// sobre a pendência e verifica se o arquivo ainda
// está associado a alguma publicação.
func (s *ServicoFotos) processarLimpezaFoto(
	ctx context.Context,
	caminho string,
) (bool, error) {
	tx, err := s.repositorio.db.Begin(ctx)

	if err != nil {
		return false, err
	}

	defer func() {
		ctxRollback, cancelar := context.WithTimeout(
			context.WithoutCancel(ctx),
			5*time.Second,
		)

		defer cancelar()

		_ = tx.Rollback(ctxRollback)
	}()

	var caminhoBloqueado string

	err = tx.QueryRow(ctx, `
		SELECT caminho_storage
		FROM public.publicacao_foto_limpeza
		WHERE caminho_storage = $1
			AND tentar_apos <= NOW()
		FOR UPDATE SKIP LOCKED
	`, caminho).Scan(&caminhoBloqueado)

	if errors.Is(err, pgx.ErrNoRows) {
		return false, nil
	}

	if err != nil {
		return false, err
	}

	var vinculado bool

	err = tx.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1
			FROM public.publicacao_foto
			WHERE caminho_storage = $1
		)
	`, caminhoBloqueado).Scan(&vinculado)

	if err != nil {
		return false, err
	}

	var erroLimpeza error

	switch {
	case vinculado:
		erroLimpeza = errors.New(
			"arquivo ainda vinculado a uma publicação",
		)

	case !padraoCaminhoFoto.MatchString(caminhoBloqueado):
		erroLimpeza = ErrFotoInvalida

	default:
		erroLimpeza = s.storage.Remover(
			ctx,
			caminhoBloqueado,
		)
	}

	if erroLimpeza != nil {
		// Preserva a pendência e adia a próxima tentativa.
		_, err := tx.Exec(ctx, `
			UPDATE public.publicacao_foto_limpeza
			SET tentar_apos = NOW() + INTERVAL '5 minutes'
			WHERE caminho_storage = $1
		`, caminhoBloqueado)

		if err != nil {
			return false, errors.Join(
				erroLimpeza,
				err,
			)
		}

		if err := tx.Commit(ctx); err != nil {
			return false, errors.Join(
				erroLimpeza,
				err,
			)
		}

		return false, erroLimpeza
	}

	_, err = tx.Exec(ctx, `
		DELETE FROM public.publicacao_foto_limpeza
		WHERE caminho_storage = $1
	`, caminhoBloqueado)

	if err != nil {
		return false, err
	}

	if err := tx.Commit(ctx); err != nil {
		return false, err
	}

	return true, nil
}

// reservarUpload registra o caminho antes do envio.
// Inclusões repetidas podem recuperar uma foto existente.
func (s *ServicoFotos) reservarUpload(
	ctx context.Context,
	usuarioID string,
	publicacaoID string,
	fotoID string,
	extensao string,
	solicitacaoID string,
	hash string,
) (string, string, *FotoPublicacao, error) {
	tx, err := s.repositorio.db.Begin(ctx)

	if err != nil {
		return "", "", nil, err
	}

	defer rollbackTransacaoFoto(tx)

	if solicitacaoID != "" {
		if err := bloquearPropria(
			ctx, tx, usuarioID, publicacaoID,
		); err != nil {
			return "", "", nil, err
		}

		existente, err := buscarEnvioFoto(
			ctx,
			tx,
			publicacaoID,
			solicitacaoID,
			hash,
		)

		if err != nil {
			return "", "", nil, err
		}

		if existente != nil {
			return "", "", existente, nil
		}
	}

	if err := bloquearEdicaoFotos(
		ctx, tx, usuarioID, publicacaoID,
	); err != nil {
		return "", "", nil, err
	}

	if fotoID == "" {
		if _, err := proximaOrdemFoto(
			ctx, tx, publicacaoID,
		); err != nil {
			return "", "", nil, err
		}
	} else {
		if _, err := buscarFoto(
			ctx, tx, publicacaoID, fotoID,
		); err != nil {
			return "", "", nil, err
		}
	}

	novoID, err := gerarIDFoto(ctx, tx)

	if err != nil {
		return "", "", nil, err
	}

	caminho := fmt.Sprintf(
		"%s/%s.%s",
		publicacaoID,
		novoID,
		extensao,
	)

	_, err = tx.Exec(ctx, `
		INSERT INTO public.publicacao_foto_limpeza (
			caminho_storage,
			tentar_apos
		)
		VALUES (
			$1,
			NOW() + INTERVAL '24 hours'
		)
	`, caminho)

	if err != nil {
		return "", "", nil, fmt.Errorf(
			"reservar caminho de upload: %w", err,
		)
	}

	if err := tx.Commit(ctx); err != nil {
		return "", "", nil, err
	}

	return novoID, caminho, nil, nil
}

// bloquearReservaUpload protege o caminho contra
// processamento concorrente durante o envio.
func bloquearReservaUpload(
	ctx context.Context,
	tx pgx.Tx,
	caminho string,
) error {
	var reservado string

	err := tx.QueryRow(ctx, `
		SELECT caminho_storage
		FROM public.publicacao_foto_limpeza
		WHERE caminho_storage = $1
			AND tentar_apos > clock_timestamp()
		FOR UPDATE
	`, caminho).Scan(&reservado)

	if errors.Is(err, pgx.ErrNoRows) {
		return fmt.Errorf(
			"%w: reserva de upload indisponível",
			ErrStorageIndisponivel,
		)
	}

	return err
}

// concluirReservaUpload remove a pendência na mesma
// transação que confirma a associação da imagem.
func concluirReservaUpload(
	ctx context.Context,
	tx pgx.Tx,
	caminho string,
) error {
	comando, err := tx.Exec(ctx, `
		DELETE FROM public.publicacao_foto_limpeza
		WHERE caminho_storage = $1
	`, caminho)

	if err != nil {
		return err
	}

	if comando.RowsAffected() != 1 {
		return fmt.Errorf(
			"reserva de upload não encontrada",
		)
	}

	return nil
}

func rollbackTransacaoFoto(tx pgx.Tx) {
	ctx, cancelar := context.WithTimeout(
		context.Background(),
		5*time.Second,
	)

	defer cancelar()

	_ = tx.Rollback(ctx)
}
