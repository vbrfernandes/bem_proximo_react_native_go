package publicacoes

import (
	"context"
	"fmt"
	"time"
)

// ResumoProprio representa uma publicação privada, independentemente da situação.
type ResumoProprio struct {
	ID string `json:"id"`
	Tipo Tipo `json:"tipo"`
	Titulo string `json:"titulo"`
	Status string `json:"status"`
	CriadoEm time.Time `json:"criado_em"`
	AtualizadoEm time.Time `json:"atualizado_em"`
}

// ListarProprias usa exclusivamente a identidade autenticada.
func (r *RepositorioPostgres) ListarProprias(ctx context.Context, usuarioID string) ([]ResumoProprio, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("iniciar consulta privada: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()
	if err := verificarConta(ctx, tx, usuarioID); err != nil {
		return nil, err
	}
	rows, err := tx.Query(ctx, `
		SELECT p.id::text, CASE
			WHEN n.publicacao_id IS NOT NULL THEN 'NECESSIDADE'
			WHEN o.publicacao_id IS NOT NULL THEN 'OFERTA'
			WHEN c.publicacao_id IS NOT NULL THEN 'CAMPANHA'
		END, p.titulo, p.status::text, p.criado_em, p.atualizado_em
		FROM public.publicacao p
		LEFT JOIN public.necessidade n ON n.publicacao_id = p.id
		LEFT JOIN public.oferta o ON o.publicacao_id = p.id
		LEFT JOIN public.campanha c ON c.publicacao_id = p.id
		WHERE p.usuario_id = $1::uuid
		ORDER BY p.criado_em DESC, p.id DESC`, usuarioID)
	if err != nil {
		return nil, fmt.Errorf("listar publicações próprias: %w", err)
	}
	defer rows.Close()
	lista := make([]ResumoProprio, 0)
	for rows.Next() {
		var p ResumoProprio
		if err := rows.Scan(&p.ID, &p.Tipo, &p.Titulo, &p.Status, &p.CriadoEm, &p.AtualizadoEm); err != nil {
			return nil, fmt.Errorf("ler publicação própria: %w", err)
		}
		lista = append(lista, p)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("percorrer publicações próprias: %w", err)
	}
	return lista, nil
}
