package publicacoes

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

// ResumoProprio representa uma publicação privada, independentemente da situação.
type ResumoProprio struct {
	FotosPendentes     bool             `json:"fotos_pendentes"`
	ID                 string           `json:"id"`
	Tipo               Tipo             `json:"tipo"`
	Titulo             string           `json:"titulo"`
	Status             string           `json:"status"`
	CriadoEm           time.Time        `json:"criado_em"`
	AtualizadoEm       time.Time        `json:"atualizado_em"`
	Categoria          string           `json:"categoria"`
	Quantidade         int              `json:"quantidade"`
	Local              string           `json:"local"`
	TotalInteressados  int              `json:"total_interessados"`
	DoacoesVinculadas  bool             `json:"doacoes_vinculadas"`
	DoacoesEmAndamento bool             `json:"doacoes_em_andamento"`
	Fotos              []FotoPublicacao `json:"fotos"`
}

// ListarProprias usa exclusivamente a identidade autenticada.
func (r *RepositorioPostgres) ListarProprias(
	ctx context.Context,
	usuarioID string,
) ([]ResumoProprio, error) {
	tx, err := r.db.Begin(ctx)

	if err != nil {
		return nil, fmt.Errorf(
			"iniciar consulta privada: %w", err,
		)
	}

	defer func() {
		_ = tx.Rollback(ctx)
	}()

	if err := verificarConta(ctx, tx, usuarioID); err != nil {
		return nil, err
	}

	rows, err := tx.Query(ctx, `
		SELECT
			p.id::text,

			CASE
				WHEN n.publicacao_id IS NOT NULL THEN 'NECESSIDADE'
				WHEN o.publicacao_id IS NOT NULL THEN 'OFERTA'
				WHEN c.publicacao_id IS NOT NULL THEN 'CAMPANHA'
			END,

			p.titulo,

			CASE
				WHEN p.status IN ('ATIVA', 'PAUSADA')
					AND c.fim < (
						statement_timestamp()
						AT TIME ZONE 'America/Sao_Paulo'
					)::date
				THEN 'EXPIRADA'
				ELSE p.status::text
			END,

			p.criado_em,
			p.atualizado_em,

			COALESCE((
				SELECT string_agg(
					DISTINCT cat.nome,
					', ' ORDER BY cat.nome
				)
				FROM public.item_publicacao ip
				JOIN public.item it
					ON it.id = ip.item_id
				JOIN public.categoria cat
					ON cat.id = it.categoria_id
				WHERE ip.publicacao_id = p.id
			), ''),

			(
				SELECT count(*)::int
				FROM public.item_publicacao ip
				WHERE ip.publicacao_id = p.id
			),

			COALESCE(
				CONCAT_WS(
					', ',
					NULLIF(e.bairro, ''),
					NULLIF(e.cidade, '')
				),
				''
			),

			(
				SELECT count(*)::int
				FROM public.conversa co
				JOIN public.conversa_participante cp
					ON cp.conversa_id = co.id
					AND cp.usuario_id = p.usuario_id
				WHERE co.publicacao_id = p.id
			),

			EXISTS (
				SELECT 1
				FROM public.doacao d
				WHERE d.publicacao_id = p.id
			),

			EXISTS (
				SELECT 1
				FROM public.doacao d
				WHERE d.publicacao_id = p.id
					AND d.status IN (
						'EM_NEGOCIACAO',
						'AGUARDANDO_ENTREGA',
						'AGUARDANDO_CONFIRMACAO'
					)
			),

			COALESCE((
				SELECT jsonb_agg(
					jsonb_build_object(
						'id', f.id::text,
						'publicacao_id', f.publicacao_id::text,
						'tipo_mime', f.tipo_mime,
						'tamanho_bytes', f.tamanho_bytes,
						'ordem', f.ordem,
						'criado_em', f.criado_em
					) ORDER BY f.ordem
				)
				FROM public.publicacao_foto f
				WHERE f.publicacao_id = p.id
			), '[]'::jsonb), p.fotos_pendentes

		FROM public.publicacao p

		LEFT JOIN public.necessidade n
			ON n.publicacao_id = p.id

		LEFT JOIN public.oferta o
			ON o.publicacao_id = p.id

		LEFT JOIN public.campanha c
			ON c.publicacao_id = p.id

		LEFT JOIN public.endereco e
			ON e.id = p.endereco_id
			AND e.usuario_id = p.usuario_id

		WHERE p.usuario_id = $1::uuid

		ORDER BY p.criado_em DESC, p.id DESC
	`, usuarioID)

	if err != nil {
		return nil, fmt.Errorf(
			"listar publicações próprias: %w", err,
		)
	}

	defer rows.Close()

	lista := make([]ResumoProprio, 0)

	for rows.Next() {
		var p ResumoProprio
		var rawFotos []byte

		if err := rows.Scan(
			&p.ID,
			&p.Tipo,
			&p.Titulo,
			&p.Status,
			&p.CriadoEm,
			&p.AtualizadoEm,
			&p.Categoria,
			&p.Quantidade,
			&p.Local,
			&p.TotalInteressados,
			&p.DoacoesVinculadas,
			&p.DoacoesEmAndamento,
			&rawFotos,
			&p.FotosPendentes,
		); err != nil {
			return nil, fmt.Errorf(
				"ler publicação própria: %w", err,
			)
		}

		if err := json.Unmarshal(
			rawFotos,
			&p.Fotos,
		); err != nil {
			return nil, fmt.Errorf(
				"ler fotos da publicação própria: %w",
				err,
			)
		}

		if p.Fotos == nil {
			p.Fotos = []FotoPublicacao{}
		}

		lista = append(lista, p)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf(
			"percorrer publicações próprias: %w", err,
		)
	}

	return lista, nil
}

var (
	ErrPublicacaoPropriaNaoEncontrada = errors.New("publicação não encontrada")
	ErrSituacaoPublicacao             = errors.New("situação não permite a operação")
	ErrPublicacaoComDoacoes           = errors.New("publicação possui doações vinculadas")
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
	nova, err := DecodificarCriacao(normalizado, time.Now())
	if err != nil {
		return Publicacao{}, err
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
		// O formulário não edita validade: omissão preserva o valor existente.
		if _, informada := campos["validade"]; informada {
			_, err = tx.Exec(ctx, `UPDATE public.oferta SET validade=$2 WHERE publicacao_id=$1::uuid`, id, nova.Validade)
		}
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
	if atual.Tipo == TipoCampanha {
		var vencida bool
		err = tx.QueryRow(ctx, `SELECT $1::date < (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date OR $2::date < (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date`, *atual.Fim, nova.Fim).Scan(&vencida)
		if err != nil {
			return Publicacao{}, err
		}
		if vencida || pub.Status != "ATIVA" {
			return Publicacao{}, ErrSituacaoPublicacao
		}
	}
	if err := tx.Commit(ctx); err != nil {
		return Publicacao{}, err
	}
	return pub, nil
}

// CancelarPropria não remove dados nem altera doações. Repetir o cancelamento
// retorna a publicação cancelada, sem alterar novamente o timestamp.
func (r *RepositorioPostgres) CancelarPropria(ctx context.Context, usuarioID, id string, motivos ...*string) (Publicacao, error) {
	var motivo *string
	if len(motivos) > 0 {
		motivo = motivos[0]
	}
	if motivo != nil && !motivoCancelamentoValido(*motivo) {
		return Publicacao{}, erroCampo("motivo", "Motivo inválido.")
	}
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
	resultado, err := tx.Exec(ctx, `UPDATE public.publicacao p
		SET status='CANCELADA', motivo_cancelamento=$2
		WHERE p.id=$1::uuid AND p.status='ATIVA'
		AND NOT EXISTS (SELECT 1 FROM public.campanha c
			WHERE c.publicacao_id=p.id
			AND c.fim < (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date)`, id, motivo)
	if err != nil {
		return Publicacao{}, err
	}
	if resultado.RowsAffected() != 1 {
		return Publicacao{}, ErrSituacaoPublicacao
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

// Motivo opcional, restrito às opções já existentes no modal.
func motivoCancelamentoValido(m string) bool {
	switch m {
	case "Não preciso mais dos itens", "Itens indisponíveis", "Publicação cadastrada incorretamente", "Mudança de planejamento", "Outro motivo":
		return true
	}
	return false
}

func DecodificarCancelamento(corpo []byte) (*string, error) {
	campos, err := lerObjeto(corpo)
	if err != nil {
		return nil, err
	}
	for k := range campos {
		if k != "motivo" {
			return nil, erroCampo(k, "Campo não permitido.")
		}
	}
	raw, ok := campos["motivo"]
	if !ok || ehNull(raw) {
		return nil, nil
	}
	m, ok := lerTexto(raw)
	if !ok || !motivoCancelamentoValido(m) {
		return nil, erroCampo("motivo", "Motivo inválido.")
	}
	return &m, nil
}

type InteressadoProprio struct {
	ConversaID string    `json:"conversa_id"`
	Nome       string    `json:"nome"`
	CriadaEm   time.Time `json:"criada_em"`
}

type ProgressoItem struct {
	ItemPublicacaoID string `json:"item_publicacao_id"`
	Arrecadado       int64  `json:"arrecadado"`
}

// EventoPublicacao contém apenas fatos persistidos, nunca status reconstruído.
type EventoPublicacao struct {
	ID               string    `json:"id"`
	Tipo             string    `json:"tipo"`
	StatusAnterior   *string   `json:"status_anterior"`
	StatusNovo       *string   `json:"status_novo"`
	SituacaoAnterior *string   `json:"situacao_anterior"`
	SituacaoNova     *string   `json:"situacao_nova"`
	RegistradoEm     time.Time `json:"registrado_em"`
	Motivo           *string   `json:"motivo"`
}

type DetalheProprio struct {
	Publicacao
	Historico          []EventoPublicacao   `json:"historico"`
	HistoricoParcial   bool                 `json:"historico_parcial"`
	Local              string               `json:"local"`
	AtualizadoEm       time.Time            `json:"atualizado_em"`
	MotivoCancelamento *string              `json:"motivo_cancelamento"`
	DoacoesVinculadas  bool                 `json:"doacoes_vinculadas"`
	DoacoesEmAndamento bool                 `json:"doacoes_em_andamento"`
	Interessados       []InteressadoProprio `json:"interessados"`
	Arrecadacao        []ProgressoItem      `json:"arrecadacao"`
}

// DetalharPropria usa somente conversas nas quais o dono participa, sem
// expor mensagens nem depender do limite da lista geral de conversas.
func (r *RepositorioPostgres) DetalharPropria(ctx context.Context, usuarioID, id string) (DetalheProprio, error) {
	var d DetalheProprio
	if !regexUUID.MatchString(id) {
		return d, ErrPublicacaoPropriaNaoEncontrada
	}
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return d, err
	}
	defer func() { _ = tx.Rollback(ctx) }()
	if err = bloquearPropria(ctx, tx, usuarioID, id); err != nil {
		return d, err
	}
	d.Publicacao, err = buscar(ctx, tx, id)
	if err != nil {
		return d, err
	}
	err = tx.QueryRow(ctx, `SELECT COALESCE(CONCAT_WS(', ',NULLIF(e.bairro,''),NULLIF(e.cidade,'')),''),p.atualizado_em,p.motivo_cancelamento,
		EXISTS(SELECT 1 FROM public.doacao x WHERE x.publicacao_id=p.id),
		EXISTS(SELECT 1 FROM public.doacao x WHERE x.publicacao_id=p.id AND x.status IN ('EM_NEGOCIACAO','AGUARDANDO_ENTREGA','AGUARDANDO_CONFIRMACAO'))
		FROM public.publicacao p LEFT JOIN public.endereco e ON e.id=p.endereco_id AND e.usuario_id=p.usuario_id
		WHERE p.id=$1::uuid`, id).Scan(&d.Local, &d.AtualizadoEm, &d.MotivoCancelamento, &d.DoacoesVinculadas, &d.DoacoesEmAndamento)
	if err != nil {
		return d, err
	}
	d.Historico, err = buscarHistorico(ctx, tx, id)
	if err != nil {
		return d, err
	}
	situacao := d.Status
	if situacao == "ATIVA" && d.Tipo != TipoCampanha && d.DoacoesEmAndamento {
		situacao = "EM_ANDAMENTO"
	}
	d.HistoricoParcial = len(d.Historico) == 0
	if len(d.Historico) > 0 {
		ultimo := d.Historico[len(d.Historico)-1]
		d.HistoricoParcial = d.Historico[0].Tipo == "CRIACAO_LEGADA" || ultimo.SituacaoNova == nil || *ultimo.SituacaoNova != situacao
	}

	d.Interessados = make([]InteressadoProprio, 0)
	rows, err := tx.Query(ctx, `SELECT c.id::text, CASE WHEN u.status='EXCLUIDA' THEN 'Conta excluída' ELSE COALESCE(cj.nome_fantasia,cf.nome_completo,'Usuário') END,c.criada_em
		FROM public.conversa c
		JOIN public.conversa_participante eu ON eu.conversa_id=c.id AND eu.usuario_id=$2::uuid
		JOIN public.conversa_participante outro ON outro.conversa_id=c.id AND outro.usuario_id<>$2::uuid
		JOIN public.usuario u ON u.id=outro.usuario_id
		LEFT JOIN public.usuario_cpf cf ON cf.usuario_id=u.id
		LEFT JOIN public.usuario_cnpj cj ON cj.usuario_id=u.id
		WHERE c.publicacao_id=$1::uuid ORDER BY c.criada_em DESC,c.id`, id, usuarioID)
	if err != nil {
		return d, err
	}
	for rows.Next() {
		var i InteressadoProprio
		if err = rows.Scan(&i.ConversaID, &i.Nome, &i.CriadaEm); err != nil {
			rows.Close()
			return d, err
		}
		d.Interessados = append(d.Interessados, i)
	}
	rows.Close()
	if err = rows.Err(); err != nil {
		return d, err
	}
	d.Arrecadacao = make([]ProgressoItem, 0)
	if d.Tipo == TipoCampanha {
		rows, err = tx.Query(ctx, `SELECT ip.id::text,COALESCE(SUM(CASE WHEN doacao.status='CONCLUIDA' AND doacao.publicacao_id=ip.publicacao_id THEN it.quantidade ELSE 0 END),0)::bigint
			FROM public.item_publicacao ip
			LEFT JOIN public.item_doacao it ON it.item_publicacao_id=ip.id
			LEFT JOIN public.doacao doacao ON doacao.id=it.doacao_id
			WHERE ip.publicacao_id=$1::uuid GROUP BY ip.id ORDER BY ip.id`, id)
		if err != nil {
			return d, err
		}
		defer rows.Close()
		for rows.Next() {
			var i ProgressoItem
			if err = rows.Scan(&i.ItemPublicacaoID, &i.Arrecadado); err != nil {
				return d, err
			}
			d.Arrecadacao = append(d.Arrecadacao, i)
		}
		if err = rows.Err(); err != nil {
			return d, err
		}
	}
	return d, nil
}

// A autorização e o lock de publicação são obtidos antes desta leitura.
// IDs crescentes preservam a sequência mesmo em transações com timestamps iguais.
func buscarHistorico(ctx context.Context, tx pgx.Tx, id string) ([]EventoPublicacao, error) {
	rows, err := tx.Query(ctx, `SELECT id::text, tipo, status_anterior::text,
        status_novo::text, situacao_anterior, situacao_nova, registrado_em, motivo FROM public.publicacao_evento
        WHERE publicacao_id=$1::uuid ORDER BY publicacao_evento.id`, id)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	eventos := make([]EventoPublicacao, 0)
	for rows.Next() {
		var evento EventoPublicacao
		if err := rows.Scan(&evento.ID, &evento.Tipo, &evento.StatusAnterior, &evento.StatusNovo, &evento.SituacaoAnterior, &evento.SituacaoNova, &evento.RegistradoEm, &evento.Motivo); err != nil {
			return nil, err
		}
		eventos = append(eventos, evento)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return eventos, nil
}
