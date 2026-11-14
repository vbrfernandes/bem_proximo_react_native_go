package perfil

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
)

// SolicitarExclusao registra o estado intermediario da exclusao.
// Permite novas tentativas quando o processo precisa ser retomado.
func (r *RepositorioPostgres) SolicitarExclusao(
	ctx context.Context,
	usuarioID string,
) (bool, error) {
	tx, err := r.pool.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return false, fmt.Errorf("iniciar exclusao de conta: %w", err)
	}
	defer tx.Rollback(ctx)

	// Bloqueia a linha para evitar alteracoes concorrentes.
	// A informacao de retomada deve ser lida antes da transicao.
	var status string
	jaPendente := false

	err = tx.QueryRow(ctx, `
		SELECT status::text
		FROM public.usuario
		WHERE id = $1::uuid
		FOR UPDATE
	`, usuarioID).Scan(&status)

	if errors.Is(err, pgx.ErrNoRows) {
		return false, ErrPerfilNaoEncontrado
	}
	if err != nil {
		return false, fmt.Errorf("consultar status para exclusao: %w", err)
	}

	switch StatusConta(status) {
	case StatusAtiva:
		resultado, err := tx.Exec(ctx, `
			UPDATE public.usuario
			SET status = 'EXCLUSAO_SOLICITADA'::public.status_conta
			WHERE id = $1::uuid
		`, usuarioID)

		if err != nil {
			return false, fmt.Errorf("marcar solicitacao de exclusao: %w", err)
		}
		if resultado.RowsAffected() != 1 {
			return false, errors.New("conta nao atualizada durante solicitacao de exclusao")
		}

	case StatusExclusaoSolicitada:
		jaPendente = true

	case StatusExcluida:
		return false, ErrContaExcluida

	default:
		return false, errors.New("status de conta inesperado")
	}

	if err := tx.Commit(ctx); err != nil {
		return false, fmt.Errorf("confirmar solicitacao de exclusao: %w", err)
	}

	return jaPendente, nil
}

// ConcluirExclusao finaliza a exclusao logica.
// Deve ser chamada somente depois do tratamento da identidade
// e das sessoes no Supabase Auth.
func (r *RepositorioPostgres) ConcluirExclusao(
	ctx context.Context,
	usuarioID string,
) error {
	tx, err := r.pool.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return fmt.Errorf("iniciar conclusao de exclusao: %w", err)
	}
	defer tx.Rollback(ctx)

	var status string

	err = tx.QueryRow(ctx, `
		SELECT status::text
		FROM public.usuario
		WHERE id = $1::uuid
		FOR UPDATE
	`, usuarioID).Scan(&status)

	if errors.Is(err, pgx.ErrNoRows) {
		return ErrPerfilNaoEncontrado
	}
	if err != nil {
		return fmt.Errorf("consultar status para concluir exclusao: %w", err)
	}

	switch StatusConta(status) {
	case StatusExclusaoSolicitada:
		resultado, err := tx.Exec(ctx, `
			UPDATE public.usuario
			SET
				status = 'EXCLUIDA'::public.status_conta,
				excluido_em = COALESCE(excluido_em, NOW())
			WHERE id = $1::uuid
		`, usuarioID)

		if err != nil {
			return fmt.Errorf("marcar conta excluida: %w", err)
		}
		if resultado.RowsAffected() != 1 {
			return errors.New("conta nao atualizada durante conclusao de exclusao")
		}

	case StatusExcluida:
		// Exclusao ja finalizada.

	case StatusAtiva:
		return errors.New("nao e permitido concluir exclusao de conta ativa")

	default:
		return errors.New("status de conta inesperado")
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("confirmar conclusao de exclusao: %w", err)
	}

	return nil
}
