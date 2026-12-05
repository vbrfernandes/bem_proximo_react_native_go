package publicacoes

import (
	"context"
	"fmt"
	"log"
	"strings"
	"time"
)

// ArmazenamentoFotos define as operações necessárias
// para persistir arquivos de publicações.

type ArmazenamentoFotos interface {
	Enviar(
		ctx context.Context,
		caminho string,
		dados []byte,
	) error

	Remover(
		ctx context.Context,
		caminho string,
	) error

	Baixar(
		ctx context.Context,
		caminho string,
	) ([]byte, error)
}

// ServicoFotos coordena as regras de negócio,
// o PostgreSQL e o Supabase Storage.
type ServicoFotos struct {
	repositorio *RepositorioPostgres
	storage     ArmazenamentoFotos
}

func NovoServicoFotos(
	repositorio *RepositorioPostgres,
	storage ArmazenamentoFotos,
) *ServicoFotos {
	if repositorio == nil {
		panic("repositório de publicações é obrigatório")
	}

	if storage == nil {
		panic("armazenamento de fotos é obrigatório")
	}

	return &ServicoFotos{
		repositorio: repositorio,
		storage:     storage,
	}
}

// ListarProprias devolve as fotos de uma publicação
// pertencente ao usuário autenticado.
func (s *ServicoFotos) ListarProprias(
	ctx context.Context,
	usuarioID string,
	publicacaoID string,
) ([]FotoPublicacao, error) {
	publicacaoID = strings.ToLower(
		strings.TrimSpace(publicacaoID),
	)

	return s.repositorio.ListarFotosProprias(
		ctx,
		usuarioID,
		publicacaoID,
	)
}

// Adicionar associa uma imagem utilizando uma chave
// idempotente fornecida pelo aplicativo.
func (s *ServicoFotos) Adicionar(
	ctx context.Context,
	usuarioID string,
	publicacaoID string,
	dados []byte,
	solicitacaoID string,
) (FotoPublicacao, error) {
	publicacaoID = strings.ToLower(
		strings.TrimSpace(publicacaoID),
	)

	solicitacaoID = strings.ToLower(
		strings.TrimSpace(solicitacaoID),
	)

	if !regexUUID.MatchString(publicacaoID) {
		return FotoPublicacao{},
			ErrPublicacaoPropriaNaoEncontrada
	}

	if !regexUUID.MatchString(solicitacaoID) {
		return FotoPublicacao{}, ErrFotoInvalida
	}

	// A idempotência considera o arquivo recebido,
	// antes de qualquer transformação.
	hash := hashFoto(dados)

	processada, tipoMime, extensao, err :=
		NormalizarFoto(dados)

	if err != nil {
		return FotoPublicacao{}, err
	}

	// Somente a imagem reconstruída será armazenada.
	dados = processada

	fotoID, caminho, existente, err := s.reservarUpload(
		ctx,
		usuarioID,
		publicacaoID,
		"",
		extensao,
		solicitacaoID,
		hash,
	)

	if err != nil {
		return FotoPublicacao{}, err
	}

	if existente != nil {
		return *existente, nil
	}

	tx, err := s.repositorio.db.Begin(ctx)

	if err != nil {
		return FotoPublicacao{}, err
	}

	defer rollbackTransacaoFoto(tx)

	if err := bloquearReservaUpload(
		ctx, tx, caminho,
	); err != nil {
		return FotoPublicacao{}, err
	}

	if err := bloquearPropria(
		ctx, tx, usuarioID, publicacaoID,
	); err != nil {
		return FotoPublicacao{}, err
	}

	_, err = iniciarOperacaoFoto(ctx, tx, publicacaoID, solicitacaoID, "adicionar", "")
	if err != nil {
		return FotoPublicacao{}, err
	}

	// Segunda verificação para requisições concorrentes.
	existente, err = buscarEnvioFoto(
		ctx,
		tx,
		publicacaoID,
		solicitacaoID,
		hash,
	)

	if err != nil {
		return FotoPublicacao{}, err
	}

	if existente != nil {
		// Nenhum upload foi iniciado para esta reserva.
		if err := concluirReservaUpload(
			ctx, tx, caminho,
		); err != nil {
			return FotoPublicacao{}, err
		}

		if err := tx.Commit(ctx); err != nil {
			return FotoPublicacao{}, err
		}

		return *existente, nil
	}

	if err := bloquearEdicaoFotos(
		ctx, tx, usuarioID, publicacaoID,
	); err != nil {
		return FotoPublicacao{}, err
	}

	ordem, err := proximaOrdemFoto(
		ctx, tx, publicacaoID,
	)

	if err != nil {
		return FotoPublicacao{}, err
	}

	foto := FotoPublicacao{
		ID:             fotoID,
		PublicacaoID:   publicacaoID,
		CaminhoStorage: caminho,
		TipoMime:       tipoMime,
		TamanhoBytes:   int64(len(dados)),
		Ordem:          ordem,
	}

	if err := s.storage.Enviar(
		ctx, caminho, dados,
	); err != nil {
		return FotoPublicacao{}, err
	}

	foto, err = inserirFoto(ctx, tx, foto)

	if err != nil {
		return FotoPublicacao{}, err
	}

	if err := confirmarOperacaoFoto(ctx, tx, publicacaoID, solicitacaoID, "adicionar", "", &foto); err != nil {
		return FotoPublicacao{}, err
	}

	if err := registrarEnvioFoto(
		ctx,
		tx,
		publicacaoID,
		solicitacaoID,
		foto.ID,
		hash,
	); err != nil {
		return FotoPublicacao{}, err
	}

	if err := concluirReservaUpload(
		ctx, tx, caminho,
	); err != nil {
		return FotoPublicacao{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return FotoPublicacao{}, fmt.Errorf(
			"confirmar inclusão da foto: %w", err,
		)
	}

	return foto, nil
}

// Remover exclui o vínculo de uma foto da publicação.
// O trigger registra a limpeza do arquivo no Storage.
func (s *ServicoFotos) Remover(
	ctx context.Context,
	usuarioID string,
	publicacaoID string,
	fotoID string,
) error {
	publicacaoID = strings.ToLower(
		strings.TrimSpace(publicacaoID),
	)

	fotoID = strings.ToLower(
		strings.TrimSpace(fotoID),
	)

	if !regexUUID.MatchString(publicacaoID) {
		return ErrPublicacaoPropriaNaoEncontrada
	}

	if !regexUUID.MatchString(fotoID) {
		return ErrFotoNaoEncontrada
	}

	tx, err := s.repositorio.db.Begin(ctx)

	if err != nil {
		return fmt.Errorf(
			"iniciar remoção da foto: %w", err,
		)
	}

	defer func() {
		ctxRollback, cancelar := context.WithTimeout(
			context.WithoutCancel(ctx),
			5*time.Second,
		)

		defer cancelar()

		_ = tx.Rollback(ctxRollback)
	}()

	parametros, _ := ctx.Value(chaveContextoFoto{}).(contextoFoto)
	if err := bloquearPropria(ctx, tx, usuarioID, publicacaoID); err != nil {
		return err
	}
	r, err := iniciarOperacaoFoto(ctx, tx, publicacaoID, parametros.chave, "remover", fotoID)
	if err != nil {
		return err
	}
	if r != nil {
		return nil
	}

	if err := bloquearEdicaoFotos(
		ctx,
		tx,
		usuarioID,
		publicacaoID,
	); err != nil {
		return err
	}

	foto, err := buscarFoto(
		ctx,
		tx,
		publicacaoID,
		fotoID,
	)

	if err != nil {
		return err
	}

	comando, err := tx.Exec(ctx, `
		DELETE FROM public.publicacao_foto
		WHERE publicacao_id = $1::uuid
			AND id = $2::uuid
	`, publicacaoID, fotoID)

	if err != nil {
		return fmt.Errorf(
			"remover vínculo da foto: %w", err,
		)
	}

	if comando.RowsAffected() != 1 {
		return ErrFotoNaoEncontrada
	}

	if err := confirmarOperacaoFoto(ctx, tx, publicacaoID, parametros.chave, "remover", fotoID, nil); err != nil {
		return err
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf(
			"confirmar remoção da foto: %w", err,
		)
	}

	// Somente após confirmar a remoção do vínculo.
	s.finalizarLimpezaFoto(foto.CaminhoStorage)

	return nil
}

// Substituir troca a imagem preservando o identificador
// da foto e sua posição na publicação.
func (s *ServicoFotos) Substituir(
	ctx context.Context,
	usuarioID string,
	publicacaoID string,
	fotoID string,
	dados []byte,
) (FotoPublicacao, error) {
	publicacaoID = strings.ToLower(
		strings.TrimSpace(publicacaoID),
	)

	fotoID = strings.ToLower(
		strings.TrimSpace(fotoID),
	)

	if !regexUUID.MatchString(publicacaoID) {
		return FotoPublicacao{},
			ErrPublicacaoPropriaNaoEncontrada
	}

	if !regexUUID.MatchString(fotoID) {
		return FotoPublicacao{}, ErrFotoNaoEncontrada
	}

	parametrosHash := parametrosOperacaoFoto(ctx)
	parametrosHash.hash = hashFoto(dados)
	ctx = context.WithValue(ctx, chaveContextoFoto{}, parametrosHash)

	processada, tipoMime, extensao, err :=
		NormalizarFoto(dados)

	if err != nil {
		return FotoPublicacao{}, err
	}

	dados = processada

	_, novoCaminho, _, err := s.reservarUpload(
		ctx,
		usuarioID,
		publicacaoID,
		fotoID,
		extensao,
		"",
		"",
	)

	if err != nil {
		return FotoPublicacao{}, err
	}

	tx, err := s.repositorio.db.Begin(ctx)

	if err != nil {
		return FotoPublicacao{}, err
	}

	defer rollbackTransacaoFoto(tx)

	if err := bloquearReservaUpload(
		ctx, tx, novoCaminho,
	); err != nil {
		return FotoPublicacao{}, err
	}

	parametros, _ := ctx.Value(chaveContextoFoto{}).(contextoFoto)
	if err := bloquearPropria(ctx, tx, usuarioID, publicacaoID); err != nil {
		return FotoPublicacao{}, err
	}
	r, err := iniciarOperacaoFoto(ctx, tx, publicacaoID, parametros.chave, "substituir", fotoID)
	if err != nil {
		return FotoPublicacao{}, err
	}
	if r != nil {
		if r.Foto == nil {
			return FotoPublicacao{}, ErrChaveFotoConflito
		}
		return *r.Foto, nil
	}

	if err := bloquearEdicaoFotos(
		ctx, tx, usuarioID, publicacaoID,
	); err != nil {
		return FotoPublicacao{}, err
	}

	foto, err := buscarFoto(
		ctx, tx, publicacaoID, fotoID,
	)

	if err != nil {
		return FotoPublicacao{}, err
	}

	caminhoAnterior := foto.CaminhoStorage

	if err := s.storage.Enviar(
		ctx, novoCaminho, dados,
	); err != nil {
		return FotoPublicacao{}, err
	}

	comando, err := tx.Exec(ctx, `
		UPDATE public.publicacao_foto
		SET caminho_storage = $3,
			tipo_mime = $4,
			tamanho_bytes = $5
		WHERE publicacao_id = $1::uuid
			AND id = $2::uuid
	`,
		publicacaoID,
		fotoID,
		novoCaminho,
		tipoMime,
		int64(len(dados)),
	)

	if err != nil {
		return FotoPublicacao{}, err
	}

	if comando.RowsAffected() != 1 {
		return FotoPublicacao{}, ErrFotoNaoEncontrada
	}

	foto.CaminhoStorage = novoCaminho
	foto.TipoMime = tipoMime
	foto.TamanhoBytes = int64(len(dados))

	if err := concluirReservaUpload(
		ctx, tx, novoCaminho,
	); err != nil {
		return FotoPublicacao{}, err
	}

	if err := confirmarOperacaoFoto(ctx, tx, publicacaoID, parametros.chave, "substituir", fotoID, &foto); err != nil {
		return FotoPublicacao{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return FotoPublicacao{}, fmt.Errorf(
			"confirmar substituição da foto: %w", err,
		)
	}

	s.finalizarLimpezaFoto(caminhoAnterior)

	return foto, nil
}

// finalizarLimpezaFoto tenta processar imediatamente
// uma pendência já registrada pelo trigger.
func (s *ServicoFotos) finalizarLimpezaFoto(
	caminho string,
) {
	ctx, cancelar := context.WithTimeout(
		context.Background(),
		40*time.Second,
	)

	defer cancelar()

	_, err := s.processarLimpezaFoto(
		ctx,
		caminho,
	)

	if err != nil {
		log.Printf(
			"limpeza de foto permanece pendente: %s",
			caminho,
		)
	}
}

// BaixarFoto devolve os bytes e o tipo MIME de uma imagem
// somente quando o usuário possui autorização de leitura.
func (s *ServicoFotos) BaixarFoto(
	ctx context.Context,
	usuarioID string,
	publicacaoID string,
	fotoID string,
) ([]byte, string, error) {
	publicacaoID = strings.ToLower(
		strings.TrimSpace(publicacaoID),
	)

	fotoID = strings.ToLower(
		strings.TrimSpace(fotoID),
	)

	foto, err := s.repositorio.buscarFotoVisivel(
		ctx,
		usuarioID,
		publicacaoID,
		fotoID,
	)

	if err != nil {
		return nil, "", err
	}

	dados, err := s.storage.Baixar(
		ctx,
		foto.CaminhoStorage,
	)

	if err != nil {
		return nil, "", err
	}

	tipoMime, _, err := ValidarFoto(dados)

	if err != nil ||
		tipoMime != foto.TipoMime ||
		int64(len(dados)) != foto.TamanhoBytes {
		return nil, "", fmt.Errorf(
			"%w: imagem incompatível com os metadados",
			ErrStorageIndisponivel,
		)
	}

	return dados, tipoMime, nil
}
