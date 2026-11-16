package perfil

import (
	"context"
	"fmt"
)

// ListarExclusoesPendentes identifica contas cuja
// exclusao foi iniciada, mas ainda nao foi concluida.
//
// A consulta e somente leitura.
// Nao altera usuarios nem acessa o Supabase Auth.
func (r *RepositorioPostgres) ListarExclusoesPendentes(
	ctx context.Context,
) ([]string, error) {
	const consulta = `
		SELECT id::text
		FROM public.usuario
		WHERE status = 'EXCLUSAO_SOLICITADA'::public.status_conta
		ORDER BY atualizado_em ASC, id ASC
		LIMIT 50
	`

	rows, err := r.pool.Query(ctx, consulta)
	if err != nil {
		return nil, fmt.Errorf(
			"listar exclusoes pendentes: %w",
			err,
		)
	}
	defer rows.Close()

	usuarios := make([]string, 0)

	for rows.Next() {
		var usuarioID string

		if err := rows.Scan(&usuarioID); err != nil {
			return nil, fmt.Errorf(
				"ler usuario com exclusao pendente: %w",
				err,
			)
		}

		usuarios = append(usuarios, usuarioID)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf(
			"percorrer exclusoes pendentes: %w",
			err,
		)
	}

	return usuarios, nil
}
