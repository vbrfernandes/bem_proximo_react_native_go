package oportunidades

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
)

type PublicacaoInstitucional struct {
	ID     string `json:"id"`
	Tipo   string `json:"tipo"`
	Titulo string `json:"titulo"`
}

type AvaliacaoInstitucional struct {
	ID         string    `json:"id"`
	Nota       int       `json:"nota"`
	Comentario string    `json:"comentario"`
	Feedback   []string  `json:"feedback"`
	CriadaEm   time.Time `json:"criada_em"`
}

type PerfilInstitucional struct {
	FotoPerfil      *string                   `json:"foto_perfil,omitempty"`
	ID              string                    `json:"id"`
	Nome            string                    `json:"nome"`
	Descricao       string                    `json:"descricao"`
	Tipo            string                    `json:"tipo"`
	Localidade      string                    `json:"localidade"`
	Publicacoes     []PublicacaoInstitucional `json:"publicacoes"`
	MediaAvaliacoes *float64                  `json:"media_avaliacoes"`
	TotalAvaliacoes int                       `json:"total_avaliacoes"`
	Avaliacoes      []AvaliacaoInstitucional  `json:"avaliacoes"`
}

// ConsultarPerfilInstitucional retorna apenas informações publicamente exibíveis.
// O cadastro não possui campo de descrição institucional na migration vigente:
// devolvemos string vazia até existir um campo persistido e autorizado.
func (r *Repositorio) ConsultarPerfilInstitucional(ctx context.Context, id string) (PerfilInstitucional, error) {
	perfil := PerfilInstitucional{
		ID:          id,
		Publicacoes: []PublicacaoInstitucional{},
		Avaliacoes:  []AvaliacaoInstitucional{},
	}
	err := r.pool.QueryRow(ctx, `
		SELECT cj.nome_fantasia, i.tipo_instituicao::text,
 (SELECT split_part(f.caminho, '/', 2) FROM public.perfil_foto f WHERE f.usuario_id=i.usuario_cnpj_id),
		  COALESCE((SELECT TRIM(CONCAT_WS(', ', NULLIF(e.bairro,''), NULLIF(e.cidade,''), NULLIF(e.estado,'')))
			FROM public.endereco e WHERE e.usuario_id=i.usuario_cnpj_id ORDER BY e.principal DESC, (e.cep IS NULL) ASC, e.criado_em ASC, e.id ASC LIMIT 1), '')
		FROM public.instituicao i
		JOIN public.usuario u ON u.id=i.usuario_cnpj_id AND u.status='ATIVA'
		JOIN public.usuario_cnpj cj ON cj.usuario_id=i.usuario_cnpj_id
		WHERE i.usuario_cnpj_id=$1::uuid
	`, id).Scan(&perfil.Nome, &perfil.Tipo, &perfil.FotoPerfil, &perfil.Localidade)
	if errors.Is(err, pgx.ErrNoRows) {
		return PerfilInstitucional{}, ErrNaoEncontrada
	}
	if err != nil {
		return PerfilInstitucional{}, fmt.Errorf("consultar instituição: %w", err)
	}

	rows, err := r.pool.Query(ctx, `
		SELECT p.id::text,
			CASE WHEN n.publicacao_id IS NOT NULL THEN 'pedido'
			     WHEN o.publicacao_id IS NOT NULL THEN 'oferta'
			     ELSE 'campanha' END,
			p.titulo
		FROM public.publicacao p
		JOIN public.usuario u ON u.id=p.usuario_id AND u.status='ATIVA'
		LEFT JOIN public.necessidade n ON n.publicacao_id=p.id
		LEFT JOIN public.oferta o ON o.publicacao_id=p.id
		LEFT JOIN public.campanha ca ON ca.publicacao_id=p.id
		WHERE p.usuario_id=$1::uuid AND p.status='ATIVA'
		  AND NOT p.fotos_pendentes
		  AND (ca.publicacao_id IS NULL OR ca.fim >= (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date)
		  AND (n.publicacao_id IS NOT NULL OR o.publicacao_id IS NOT NULL OR ca.publicacao_id IS NOT NULL)
		ORDER BY p.criado_em DESC, p.id DESC
		LIMIT 30
	`, id)
	if err != nil {
		return PerfilInstitucional{}, fmt.Errorf("consultar publicações institucionais: %w", err)
	}
	for rows.Next() {
		var item PublicacaoInstitucional
		if err = rows.Scan(&item.ID, &item.Tipo, &item.Titulo); err != nil {
			rows.Close()
			return PerfilInstitucional{}, fmt.Errorf("ler publicação institucional: %w", err)
		}
		perfil.Publicacoes = append(perfil.Publicacoes, item)
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return PerfilInstitucional{}, fmt.Errorf("percorrer publicações institucionais: %w", err)
	}

	err = r.pool.QueryRow(ctx, `SELECT AVG(a.nota)::float8,COUNT(*)::int FROM public.avaliacao a JOIN public.usuario u ON u.id=a.avaliador_id AND u.status='ATIVA' WHERE a.avaliado_id=$1::uuid AND a.doacao_id IS NULL`, id).Scan(&perfil.MediaAvaliacoes, &perfil.TotalAvaliacoes)
	if err != nil {
		return PerfilInstitucional{}, fmt.Errorf("consultar média institucional: %w", err)
	}
	// Doações possuem doacao_id; para a leitura institucional consideramos
	// apenas avaliações institucionais sem vínculo com uma doação (#226).
	rows, err = r.pool.Query(ctx, `
		SELECT a.id::text, a.nota, COALESCE(a.comentario, ''), a.feedback, a.criada_em
		FROM public.avaliacao a
		JOIN public.usuario avaliador ON avaliador.id=a.avaliador_id AND avaliador.status='ATIVA'
		WHERE a.avaliado_id=$1::uuid AND a.doacao_id IS NULL
		ORDER BY a.criada_em DESC, a.id DESC
		LIMIT 30
	`, id)
	if err != nil {
		return PerfilInstitucional{}, fmt.Errorf("consultar avaliações institucionais: %w", err)
	}
	for rows.Next() {
		var avaliacao AvaliacaoInstitucional
		if err = rows.Scan(&avaliacao.ID, &avaliacao.Nota, &avaliacao.Comentario, &avaliacao.Feedback, &avaliacao.CriadaEm); err != nil {
			rows.Close()
			return PerfilInstitucional{}, fmt.Errorf("ler avaliação institucional: %w", err)
		}
		perfil.Avaliacoes = append(perfil.Avaliacoes, avaliacao)
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return PerfilInstitucional{}, fmt.Errorf("percorrer avaliações institucionais: %w", err)
	}
	return perfil, nil
}
