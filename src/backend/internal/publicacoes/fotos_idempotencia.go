package publicacoes

import (
	"context"
	"crypto/sha256"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
)

var ErrChaveFotoConflito = errors.New(
	"chave de envio da foto em conflito",
)

func hashFoto(dados []byte) string {
	return fmt.Sprintf("%x", sha256.Sum256(dados))
}

// buscarEnvioFoto deve ser chamado após bloquear
// e autorizar o proprietário da publicação.
func buscarEnvioFoto(
	ctx context.Context,
	tx pgx.Tx,
	publicacaoID string,
	solicitacaoID string,
	hash string,
) (*FotoPublicacao, error) {
	var fotoID string
	var hashGravado string

	err := tx.QueryRow(ctx, `
		SELECT foto_id::text, hash_sha256
		FROM public.publicacao_foto_envio
		WHERE publicacao_id = $1::uuid
			AND solicitacao_id = $2::uuid
	`,
		publicacaoID,
		solicitacaoID,
	).Scan(
		&fotoID,
		&hashGravado,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}

	if err != nil {
		return nil, err
	}

	if hashGravado != hash {
		return nil, ErrChaveFotoConflito
	}

	foto, err := buscarFoto(
		ctx,
		tx,
		publicacaoID,
		fotoID,
	)

	if errors.Is(err, ErrFotoNaoEncontrada) {
		// Não recria uma foto anteriormente removida.
		return nil, ErrChaveFotoConflito
	}

	if err != nil {
		return nil, err
	}

	return &foto, nil
}

// registrarEnvioFoto registra a chave na mesma
// transação que confirma os metadados da foto.
func registrarEnvioFoto(
	ctx context.Context,
	tx pgx.Tx,
	publicacaoID string,
	solicitacaoID string,
	fotoID string,
	hash string,
) error {
	_, err := tx.Exec(ctx, `
		INSERT INTO public.publicacao_foto_envio (
			publicacao_id,
			solicitacao_id,
			foto_id,
			hash_sha256
		)
		VALUES (
			$1::uuid,
			$2::uuid,
			$3::uuid,
			$4
		)
	`,
		publicacaoID,
		solicitacaoID,
		fotoID,
		hash,
	)

	return err
}
