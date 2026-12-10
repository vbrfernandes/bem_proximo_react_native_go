package publicacoes

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
)

var (
	ErrLimiteFotos = errors.New(
		"limite de fotos da publicação atingido",
	)

	ErrFotoNaoEncontrada = errors.New(
		"foto não encontrada",
	)
)

// FotoPublicacao representa os metadados persistidos de uma foto.
type FotoPublicacao struct {
	ID             string    `json:"id"`
	PublicacaoID   string    `json:"publicacao_id"`
	CaminhoStorage string    `json:"-"`
	TipoMime       string    `json:"tipo_mime"`
	TamanhoBytes   int64     `json:"tamanho_bytes"`
	Ordem          int       `json:"ordem"`
	CriadoEm       time.Time `json:"criado_em"`
}

// listarFotos consulta as fotos associadas à publicação.
// A autorização deve ser realizada antes desta consulta.
func listarFotos(
	ctx context.Context,
	db consultor,
	publicacaoID string,
) ([]FotoPublicacao, error) {
	rows, err := db.Query(ctx, `
		SELECT
			id::text,
			publicacao_id::text,
			caminho_storage,
			tipo_mime,
			tamanho_bytes,
			ordem,
			criado_em
		FROM public.publicacao_foto
		WHERE publicacao_id = $1::uuid
		ORDER BY ordem ASC
	`, publicacaoID)

	if err != nil {
		return nil, fmt.Errorf(
			"consultar fotos da publicação: %w", err,
		)
	}

	defer rows.Close()

	fotos := make([]FotoPublicacao, 0)

	for rows.Next() {
		var foto FotoPublicacao

		err := rows.Scan(
			&foto.ID,
			&foto.PublicacaoID,
			&foto.CaminhoStorage,
			&foto.TipoMime,
			&foto.TamanhoBytes,
			&foto.Ordem,
			&foto.CriadoEm,
		)

		if err != nil {
			return nil, fmt.Errorf(
				"ler foto da publicação: %w", err,
			)
		}

		fotos = append(fotos, foto)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf(
			"percorrer fotos da publicação: %w", err,
		)
	}

	return fotos, nil
}

// ListarFotosProprias permite consultar as fotos de uma
// publicação pertencente ao usuário autenticado.
func (r *RepositorioPostgres) ListarFotosProprias(
	ctx context.Context,
	usuarioID string,
	publicacaoID string,
) ([]FotoPublicacao, error) {
	if !regexUUID.MatchString(publicacaoID) {
		return nil, ErrPublicacaoPropriaNaoEncontrada
	}

	tx, err := r.db.Begin(ctx)

	if err != nil {
		return nil, fmt.Errorf(
			"iniciar consulta de fotos: %w", err,
		)
	}

	defer func() {
		_ = tx.Rollback(ctx)
	}()

	if err := bloquearPropria(
		ctx,
		tx,
		usuarioID,
		publicacaoID,
	); err != nil {
		return nil, err
	}

	return listarFotos(ctx, tx, publicacaoID)
}

// bloquearEdicaoFotos reutiliza as regras de propriedade
// e edição de publicações existentes.
func bloquearEdicaoFotos(
	ctx context.Context,
	tx pgx.Tx,
	usuarioID string,
	publicacaoID string,
) error {
	if !regexUUID.MatchString(publicacaoID) {
		return ErrPublicacaoPropriaNaoEncontrada
	}

	if err := bloquearPropria(
		ctx,
		tx,
		usuarioID,
		publicacaoID,
	); err != nil {
		return err
	}

	publicacao, err := buscar(ctx, tx, publicacaoID)

	if err != nil {
		return err
	}

	if publicacao.Status != "ATIVA" {
		return ErrSituacaoPublicacao
	}

	var vinculada bool

	err = tx.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1
			FROM public.doacao
			WHERE publicacao_id = $1::uuid
		)
		OR EXISTS (
			SELECT 1
			FROM public.item_doacao d
			JOIN public.item_publicacao i
				ON i.id = d.item_publicacao_id
			WHERE i.publicacao_id = $1::uuid
		)
	`, publicacaoID).Scan(&vinculada)

	if err != nil {
		return fmt.Errorf(
			"verificar doações vinculadas: %w", err,
		)
	}

	if vinculada {
		return ErrPublicacaoComDoacoes
	}

	return nil
}

// proximaOrdemFoto encontra a primeira posição disponível.
// Deve ser utilizada após bloquear a publicação na transação.
func proximaOrdemFoto(
	ctx context.Context,
	tx pgx.Tx,
	publicacaoID string,
) (int, error) {
	var ordem int

	err := tx.QueryRow(ctx, `
		SELECT posicao
		FROM generate_series(1, $2::int) AS s(posicao)
		WHERE NOT EXISTS (
			SELECT 1
			FROM public.publicacao_foto f
			WHERE f.publicacao_id = $1::uuid
				AND f.ordem = s.posicao
		)
		ORDER BY posicao
		LIMIT 1
	`, publicacaoID, MaxFotosPublicacao).Scan(&ordem)

	if errors.Is(err, pgx.ErrNoRows) {
		return 0, ErrLimiteFotos
	}

	if err != nil {
		return 0, fmt.Errorf(
			"consultar posição disponível: %w", err,
		)
	}

	return ordem, nil
}

// gerarIDFoto utiliza o gerador UUID do PostgreSQL.
func gerarIDFoto(
	ctx context.Context,
	tx pgx.Tx,
) (string, error) {
	var id string

	err := tx.QueryRow(
		ctx,
		`SELECT gen_random_uuid()::text`,
	).Scan(&id)

	if err != nil {
		return "", fmt.Errorf(
			"gerar identificador da foto: %w", err,
		)
	}

	return id, nil
}

// inserirFoto grava o vínculo e os metadados.
// A camada de serviço deverá coordenar o upload,
// a autorização e a confirmação da transação.
func inserirFoto(
	ctx context.Context,
	tx pgx.Tx,
	foto FotoPublicacao,
) (FotoPublicacao, error) {
	err := tx.QueryRow(ctx, `
		INSERT INTO public.publicacao_foto (
			id,
			publicacao_id,
			caminho_storage,
			tipo_mime,
			tamanho_bytes,
			ordem
		)
		VALUES (
			$1::uuid,
			$2::uuid,
			$3,
			$4,
			$5,
			$6
		)
		RETURNING criado_em
	`,
		foto.ID,
		foto.PublicacaoID,
		foto.CaminhoStorage,
		foto.TipoMime,
		foto.TamanhoBytes,
		foto.Ordem,
	).Scan(&foto.CriadoEm)

	if err != nil {
		return FotoPublicacao{}, fmt.Errorf(
			"persistir foto da publicação: %w", err,
		)
	}

	return foto, nil
}

// buscarFoto consulta uma foto vinculada à publicação.
// Deve ser utilizada após a autorização.
func buscarFoto(
	ctx context.Context,
	db consultor,
	publicacaoID string,
	fotoID string,
) (FotoPublicacao, error) {
	if !regexUUID.MatchString(fotoID) {
		return FotoPublicacao{}, ErrFotoNaoEncontrada
	}

	var foto FotoPublicacao

	err := db.QueryRow(ctx, `
		SELECT
			id::text,
			publicacao_id::text,
			caminho_storage,
			tipo_mime,
			tamanho_bytes,
			ordem,
			criado_em
		FROM public.publicacao_foto
		WHERE publicacao_id = $1::uuid
			AND id = $2::uuid
	`, publicacaoID, fotoID).Scan(
		&foto.ID,
		&foto.PublicacaoID,
		&foto.CaminhoStorage,
		&foto.TipoMime,
		&foto.TamanhoBytes,
		&foto.Ordem,
		&foto.CriadoEm,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return FotoPublicacao{}, ErrFotoNaoEncontrada
	}

	if err != nil {
		return FotoPublicacao{}, fmt.Errorf(
			"buscar foto da publicação: %w", err,
		)
	}

	return foto, nil
}

// buscarFotoVisivel consulta uma foto respeitando
// a propriedade e as regras de visibilidade pública.
func (r *RepositorioPostgres) buscarFotoVisivel(
	ctx context.Context,
	usuarioID string,
	publicacaoID string,
	fotoID string,
) (FotoPublicacao, error) {
	if !regexUUID.MatchString(usuarioID) ||
		!regexUUID.MatchString(publicacaoID) ||
		!regexUUID.MatchString(fotoID) {
		return FotoPublicacao{}, ErrFotoNaoEncontrada
	}

	rows, err := r.db.Query(ctx, `
		SELECT
			f.id::text,
			f.publicacao_id::text,
			f.caminho_storage,
			f.tipo_mime,
			f.tamanho_bytes,
			f.ordem,
			f.criado_em

		FROM public.publicacao_foto f

		JOIN public.publicacao p
			ON p.id = f.publicacao_id

		JOIN public.usuario dono
			ON dono.id = p.usuario_id
			AND dono.status = 'ATIVA'

		JOIN public.usuario solicitante
			ON solicitante.id = $1::uuid
			AND solicitante.status = 'ATIVA'

		LEFT JOIN public.necessidade n
			ON n.publicacao_id = p.id

		LEFT JOIN public.oferta o
			ON o.publicacao_id = p.id

		LEFT JOIN public.campanha ca
			ON ca.publicacao_id = p.id

		WHERE p.id = $2::uuid
			AND f.id = $3::uuid

			AND (
				p.usuario_id = solicitante.id

				-- Quem participa de uma doação da publicação continua vendo
				-- a foto, mesmo depois de ela deixar de estar ATIVA.
				OR EXISTS (
					SELECT 1
					FROM public.doacao dp
					WHERE dp.publicacao_id = p.id
						AND (
							dp.doador_id = solicitante.id
							OR dp.donatario_id = solicitante.id
						)
				)

				OR (
					p.status = 'ATIVA' AND NOT p.fotos_pendentes

					AND (
						ca.publicacao_id IS NULL
						OR ca.fim >= (
							statement_timestamp()
							AT TIME ZONE 'America/Sao_Paulo'
						)::date
					)

					AND (
						n.publicacao_id IS NOT NULL
						OR o.publicacao_id IS NOT NULL
						OR ca.publicacao_id IS NOT NULL
					)
				)
			)
	`,
		usuarioID,
		publicacaoID,
		fotoID,
	)

	if err != nil {
		return FotoPublicacao{}, fmt.Errorf(
			"consultar visibilidade da foto: %w",
			err,
		)
	}

	defer rows.Close()

	if !rows.Next() {
		if err := rows.Err(); err != nil {
			return FotoPublicacao{}, fmt.Errorf(
				"consultar foto: %w", err,
			)
		}

		return FotoPublicacao{}, ErrFotoNaoEncontrada
	}

	var foto FotoPublicacao

	err = rows.Scan(
		&foto.ID,
		&foto.PublicacaoID,
		&foto.CaminhoStorage,
		&foto.TipoMime,
		&foto.TamanhoBytes,
		&foto.Ordem,
		&foto.CriadoEm,
	)

	if err != nil {
		return FotoPublicacao{}, fmt.Errorf(
			"ler foto autorizada: %w", err,
		)
	}

	return foto, nil
}
