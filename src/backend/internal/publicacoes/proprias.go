package publicacoes

import (
	"context"
	"encoding/json"
	"errors"
	"strings"

	"github.com/jackc/pgx/v5"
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

var (
	ErrPublicacaoPropriaNaoEncontrada = errors.New("publicação não encontrada")
	ErrSituacaoPublicacao = errors.New("situação não permite a operação")
	ErrPublicacaoComDoacoes = errors.New("publicação possui doações vinculadas")
)

// bloquearPropria confere a propriedade antes de obter os dados e serializa
// alterações na publicação. O bloqueio também impede novas referências FK
// enquanto a operação verifica as doações existentes.
func bloquearPropria(ctx context.Context, tx pgx.Tx, usuarioID, id string) error {
	if err := verificarConta(ctx, tx, usuarioID); err != nil {
		return err
	}
	var encontrado string
	err := tx.QueryRow(ctx, `SELECT id::text FROM public.publicacao
		WHERE id = $1::uuid AND usuario_id = $2::uuid FOR UPDATE`, id, usuarioID).Scan(&encontrado)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrPublicacaoPropriaNaoEncontrada
	}
	return err
}

// BuscarPropria inclui publicações encerradas, sem revelar registros alheios.
func (r *RepositorioPostgres) BuscarPropria(ctx context.Context, usuarioID, id string) (Publicacao, error) {
	if !regexUUID.MatchString(id) {
		return Publicacao{}, ErrPublicacaoPropriaNaoEncontrada
	}
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return Publicacao{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()
	if err := bloquearPropria(ctx, tx, usuarioID, id); err != nil {
		return Publicacao{}, err
	}
	return buscar(ctx, tx, id)
}

// AtualizarPropria recebe a representação editável completa, sem ID no corpo.
// Reutiliza a validação de criação, mas não permite trocar o tipo.
func (r *RepositorioPostgres) AtualizarPropria(ctx context.Context, usuarioID, id string, corpo []byte) (Publicacao, error) {
	if !regexUUID.MatchString(id) {
		return Publicacao{}, ErrPublicacaoPropriaNaoEncontrada
	}
	campos, err := lerObjeto(corpo)
	if err != nil {
		return Publicacao{}, err
	}
	if _, existe := campos["id"]; existe {
		return Publicacao{}, erroCampo("id", "Campo não permitido.")
	}
	campos["id"], _ = json.Marshal(strings.ToLower(id))
	normalizado, err := json.Marshal(campos)
	if err != nil {
		return Publicacao{}, err
	}
	nova, err := DecodificarCriacao(normalizado, time.Now())
	if err != nil {
		return Publicacao{}, err
	}
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return Publicacao{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()
	if err := bloquearPropria(ctx, tx, usuarioID, id); err != nil {
		return Publicacao{}, err
	}
	atual, err := buscar(ctx, tx, id)
	if err != nil {
		return Publicacao{}, err
	}
	if atual.Status != "ATIVA" {
		return Publicacao{}, ErrSituacaoPublicacao
	}
	if atual.Tipo != nova.Tipo {
		return Publicacao{}, erroCampo("tipo", "Não é permitido alterar o tipo.")
	}
	var vinculada bool
	err = tx.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM public.doacao WHERE publicacao_id = $1::uuid)
		OR EXISTS (SELECT 1 FROM public.item_doacao d JOIN public.item_publicacao i
		ON i.id = d.item_publicacao_id WHERE i.publicacao_id = $1::uuid)`, id).Scan(&vinculada)
	if err != nil {
		return Publicacao{}, err
	}
	if vinculada {
		return Publicacao{}, ErrPublicacaoComDoacoes
	}
	if _, err := tx.Exec(ctx, `UPDATE public.publicacao SET titulo=$2, descricao=$3,
		endereco_id=NULL WHERE id=$1::uuid`, id, nova.Titulo, nova.Descricao); err != nil {
		return Publicacao{}, err
	}
	if nova.EnderecoID != nil {
		if err := vincularEndereco(ctx, tx, usuarioID, id, *nova.EnderecoID); err != nil {
			return Publicacao{}, err
		}
	}
	switch nova.Tipo {
	case TipoNecessidade:
		_, err = tx.Exec(ctx, `UPDATE public.necessidade SET recorrente=$2 WHERE publicacao_id=$1::uuid`, id, nova.Recorrente)
	case TipoOferta:
		_, err = tx.Exec(ctx, `UPDATE public.oferta SET validade=$2 WHERE publicacao_id=$1::uuid`, id, nova.Validade)
	case TipoCampanha:
		_, err = tx.Exec(ctx, `UPDATE public.campanha SET inicio=$2::date, fim=$3::date, forma_entrega=$4 WHERE publicacao_id=$1::uuid`, id, nova.Inicio, nova.Fim, nova.FormaEntrega)
	}
	if err != nil {
		return Publicacao{}, err
	}
	if _, err := tx.Exec(ctx, `DELETE FROM public.item_publicacao WHERE publicacao_id=$1::uuid`, id); err != nil {
		return Publicacao{}, err
	}
	if err := gravarItens(ctx, tx, nova); err != nil {
		return Publicacao{}, err
	}
	pub, err := buscar(ctx, tx, id)
	if err != nil {
		return Publicacao{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Publicacao{}, err
	}
	return pub, nil
}

// CancelarPropria não remove dados nem altera doações. Repetir o cancelamento
// retorna a publicação cancelada, sem alterar novamente o timestamp.
func (r *RepositorioPostgres) CancelarPropria(ctx context.Context, usuarioID, id string) (Publicacao, error) {
	if !regexUUID.MatchString(id) {
		return Publicacao{}, ErrPublicacaoPropriaNaoEncontrada
	}
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return Publicacao{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()
	if err := bloquearPropria(ctx, tx, usuarioID, id); err != nil {
		return Publicacao{}, err
	}
	atual, err := buscar(ctx, tx, id)
	if err != nil {
		return Publicacao{}, err
	}
	if atual.Status == "CANCELADA" {
		return atual, nil
	}
	if atual.Status != "ATIVA" {
		return Publicacao{}, ErrSituacaoPublicacao
	}
	var emAndamento bool
	err = tx.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM public.doacao
		WHERE publicacao_id=$1::uuid AND status IN ('EM_NEGOCIACAO','AGUARDANDO_ENTREGA','AGUARDANDO_CONFIRMACAO'))`, id).Scan(&emAndamento)
	if err != nil {
		return Publicacao{}, err
	}
	if emAndamento {
		return Publicacao{}, ErrPublicacaoComDoacoes
	}
	if _, err := tx.Exec(ctx, `UPDATE public.publicacao SET status='CANCELADA' WHERE id=$1::uuid`, id); err != nil {
		return Publicacao{}, err
	}
	pub, err := buscar(ctx, tx, id)
	if err != nil {
		return Publicacao{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Publicacao{}, err
	}
	return pub, nil
}
