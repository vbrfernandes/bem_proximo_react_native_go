// Package doacoes persiste a operação entre os participantes do chat (#225).
package doacoes

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
	"io"
	"regexp"
	"strings"
	"time"
)

var ErrNaoEncontrada = errors.New("doação não encontrada")
var ErrConflito = errors.New("operação incompatível com o estado ou disponibilidade atual")
var ErrInvalido = errors.New("dados inválidos")
var ErrConta = errors.New("conta inativa")
var uuid = regexp.MustCompile(`(?i)^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`)

type Item struct {
	ID         string `json:"item_publicacao_id"`
	Quantidade int    `json:"quantidade"`
	Nome       string `json:"nome"`
	Unidade    string `json:"unidade"`
	Categoria  string `json:"categoria"`
}
type Participante struct {
	ID    string `json:"id"`
	Nome  string `json:"nome"`
	Papel string `json:"papel"`
	// Versão da foto de perfil; nulo sem foto ou com conta excluída.
	FotoPerfil *string `json:"foto_perfil"`
}
type Doacao struct {
	FotoCapaID    *string        `json:"foto_capa_id"`
	Versao        int            `json:"versao"`
	ID            string         `json:"id"`
	PublicacaoID  string         `json:"publicacao_id"`
	ConversaID    string         `json:"conversa_id"`
	DoadorID      string         `json:"doador_id"`
	DonatarioID   string         `json:"donatario_id"`
	Status        string         `json:"status"`
	Titulo        string         `json:"titulo"`
	Descricao     string         `json:"descricao"`
	Tipo          string         `json:"tipo"`
	Local         string         `json:"local"`
	FormaEntrega  string         `json:"forma_entrega"`
	DataCombinada string         `json:"data_combinada"`
	Observacao    string         `json:"observacao"`
	IniciadaEm    time.Time      `json:"iniciada_em"`
	ConcluidaEm   *time.Time     `json:"concluida_em"`
	Itens         []Item         `json:"itens"`
	Participantes []Participante `json:"participantes"`
}
type Inicio struct {
	ID         string       `json:"id"`
	ConversaID string       `json:"conversa_id"`
	Itens      []ItemPedido `json:"itens"`
}
type ItemPedido struct {
	ID         string `json:"item_publicacao_id"`
	Quantidade int    `json:"quantidade"`
}
type Alteracao struct {
	VersaoEsperada    int    `json:"versao_esperada"`
	Status            string `json:"status"`
	StatusEsperado    string `json:"status_esperado"`
	FormaEntrega      string `json:"forma_entrega"`
	DataCombinada     string `json:"data_combinada"`
	Observacao        string `json:"observacao"`
	formaOmitida      bool
	dataOmitida       bool
	observacaoOmitida bool
}

// Omitir preserva o acordo; string vazia representa uma limpeza explícita.
func (a *Alteracao) UnmarshalJSON(b []byte) error {
	type campos Alteracao
	var valor campos
	dec := json.NewDecoder(strings.NewReader(string(b)))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&valor); err != nil {
		return err
	}
	var presentes map[string]json.RawMessage
	if err := json.Unmarshal(b, &presentes); err != nil {
		return err
	}
	for _, nome := range []string{"forma_entrega", "data_combinada", "observacao"} {
		if string(presentes[nome]) == "null" {
			return ErrInvalido
		}
	}
	*a = Alteracao(valor)
	_, forma := presentes["forma_entrega"]
	a.formaOmitida = !forma
	_, data := presentes["data_combinada"]
	a.dataOmitida = !data
	_, obs := presentes["observacao"]
	a.observacaoOmitida = !obs
	return nil
}

type Repositorio struct{ db *pgxpool.Pool }

func NovoRepositorio(db *pgxpool.Pool) *Repositorio { return &Repositorio{db} }
func conta(ctx context.Context, tx pgx.Tx, u string) error {
	var ativa bool
	if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM public.usuario WHERE id=$1::uuid AND status='ATIVA')`, u).Scan(&ativa); err != nil {
		return err
	}
	if !ativa {
		return ErrConta
	}
	return nil
}
func (r *Repositorio) Listar(ctx context.Context, u string) ([]Doacao, error) {
	tx, e := r.db.Begin(ctx)
	if e != nil {
		return nil, e
	}
	defer tx.Rollback(ctx)
	if e = conta(ctx, tx, u); e != nil {
		return nil, e
	}
	rows, e := tx.Query(ctx, `SELECT id::text FROM public.doacao WHERE doador_id=$1::uuid OR donatario_id=$1::uuid ORDER BY iniciada_em DESC,id`, u)
	if e != nil {
		return nil, e
	}
	ids := []string{}
	for rows.Next() {
		var id string
		if e = rows.Scan(&id); e != nil {
			rows.Close()
			return nil, e
		}
		ids = append(ids, id)
	}
	rows.Close()
	if e = rows.Err(); e != nil {
		return nil, e
	}
	lista := []Doacao{}
	for _, id := range ids {
		d, e := buscar(ctx, tx, u, id)
		if e != nil {
			return nil, e
		}
		lista = append(lista, d)
	}
	return lista, nil
}
func (r *Repositorio) Buscar(ctx context.Context, u, id string) (Doacao, error) {
	if !uuid.MatchString(id) {
		return Doacao{}, ErrNaoEncontrada
	}
	tx, e := r.db.Begin(ctx)
	if e != nil {
		return Doacao{}, e
	}
	defer tx.Rollback(ctx)
	if e = conta(ctx, tx, u); e != nil {
		return Doacao{}, e
	}
	return buscar(ctx, tx, u, id)
}
func buscar(ctx context.Context, tx pgx.Tx, u, id string) (Doacao, error) {
	var d Doacao
	e := tx.QueryRow(ctx, `SELECT d.id::text,d.publicacao_id::text,COALESCE(d.conversa_id::text,''),d.doador_id::text,d.donatario_id::text,d.status::text,p.titulo,p.descricao,
 CASE WHEN o.publicacao_id IS NOT NULL THEN 'oferta' WHEN c.publicacao_id IS NOT NULL THEN 'campanha' ELSE 'pedido' END,
 COALESCE(CONCAT_WS(', ',NULLIF(en.bairro,''),NULLIF(en.cidade,'')),''),COALESCE(d.forma_entrega,''),COALESCE(to_char(d.data_combinada,'YYYY-MM-DD'),''),d.observacao,d.iniciada_em,d.concluida_em,d.versao,
 (SELECT f.id::text FROM public.publicacao_foto f WHERE f.publicacao_id=p.id ORDER BY f.ordem,f.id LIMIT 1)
 FROM public.doacao d JOIN public.publicacao p ON p.id=d.publicacao_id
 LEFT JOIN public.oferta o ON o.publicacao_id=p.id LEFT JOIN public.campanha c ON c.publicacao_id=p.id LEFT JOIN public.endereco en ON en.id=p.endereco_id AND en.usuario_id=p.usuario_id
 WHERE d.id=$1::uuid AND (d.doador_id=$2::uuid OR d.donatario_id=$2::uuid)`, id, u).Scan(&d.ID, &d.PublicacaoID, &d.ConversaID, &d.DoadorID, &d.DonatarioID, &d.Status, &d.Titulo, &d.Descricao, &d.Tipo, &d.Local, &d.FormaEntrega, &d.DataCombinada, &d.Observacao, &d.IniciadaEm, &d.ConcluidaEm, &d.Versao, &d.FotoCapaID)
	if errors.Is(e, pgx.ErrNoRows) {
		return d, ErrNaoEncontrada
	}
	if e != nil {
		return d, e
	}
	d.Itens = []Item{}
	rows, e := tx.Query(ctx, `SELECT ip.id::text,di.quantidade,it.nome,ip.unidade,cat.nome FROM public.item_doacao di JOIN public.item_publicacao ip ON ip.id=di.item_publicacao_id JOIN public.item it ON it.id=ip.item_id JOIN public.categoria cat ON cat.id=it.categoria_id WHERE di.doacao_id=$1::uuid ORDER BY ip.id`, id)
	if e != nil {
		return d, e
	}
	for rows.Next() {
		var i Item
		if e = rows.Scan(&i.ID, &i.Quantidade, &i.Nome, &i.Unidade, &i.Categoria); e != nil {
			rows.Close()
			return d, e
		}
		d.Itens = append(d.Itens, i)
	}
	rows.Close()
	if e = rows.Err(); e != nil {
		return d, e
	}
	d.Participantes = []Participante{}
	rows, e = tx.Query(ctx, `SELECT u.id::text,CASE WHEN u.status='EXCLUIDA' THEN 'Conta excluída' ELSE COALESCE(cj.nome_fantasia,cf.nome_completo,'Usuário') END,CASE WHEN u.id=$1::uuid THEN 'Doadora' ELSE 'Donatária' END,(SELECT split_part(pf.caminho,'/',2) FROM public.perfil_foto pf WHERE pf.usuario_id=u.id AND u.status='ATIVA') FROM public.usuario u LEFT JOIN public.usuario_cpf cf ON cf.usuario_id=u.id LEFT JOIN public.usuario_cnpj cj ON cj.usuario_id=u.id WHERE u.id IN ($1::uuid,$2::uuid) ORDER BY u.id`, d.DoadorID, d.DonatarioID)
	if e != nil {
		return d, e
	}
	defer rows.Close()
	for rows.Next() {
		var p Participante
		if e = rows.Scan(&p.ID, &p.Nome, &p.Papel, &p.FotoPerfil); e != nil {
			return d, e
		}
		d.Participantes = append(d.Participantes, p)
	}
	return d, rows.Err()
}
func (r *Repositorio) Iniciar(ctx context.Context, u string, n Inicio) (Doacao, error) {
	if !uuid.MatchString(n.ID) || !uuid.MatchString(n.ConversaID) || len(n.Itens) == 0 || len(n.Itens) > 20 {
		return Doacao{}, ErrInvalido
	}
	vistos := map[string]bool{}
	for _, i := range n.Itens {
		key := strings.ToLower(i.ID)
		if !uuid.MatchString(i.ID) || i.Quantidade < 1 || i.Quantidade > 9999 || vistos[key] {
			return Doacao{}, ErrInvalido
		}
		vistos[key] = true
	}
	tx, e := r.db.Begin(ctx)
	if e != nil {
		return Doacao{}, e
	}
	defer tx.Rollback(ctx)
	if e = conta(ctx, tx, u); e != nil {
		return Doacao{}, e
	}
	var pub, dono, outro, tipo, status string
	var elegivel bool
	e = tx.QueryRow(ctx, `SELECT p.id::text,p.usuario_id::text,cp.usuario_id::text,CASE WHEN o.publicacao_id IS NOT NULL THEN 'oferta' ELSE 'pedido' END,p.status::text,
 NOT p.fotos_pendentes AND du.status='ATIVA' AND ou.status='ATIVA' AND NOT EXISTS(SELECT 1 FROM public.campanha ca WHERE ca.publicacao_id=p.id AND ca.fim < (clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date) AND (o.validade IS NULL OR o.validade>=clock_timestamp())
 FROM public.conversa c JOIN public.conversa_participante eu ON eu.conversa_id=c.id AND eu.usuario_id=$2::uuid JOIN public.conversa_participante cp ON cp.conversa_id=c.id AND cp.usuario_id<>$2::uuid
 JOIN public.publicacao p ON p.id=c.publicacao_id JOIN public.usuario du ON du.id=p.usuario_id JOIN public.usuario ou ON ou.id=cp.usuario_id LEFT JOIN public.oferta o ON o.publicacao_id=p.id
 WHERE c.id=$1::uuid FOR UPDATE OF p`, n.ConversaID, u).Scan(&pub, &dono, &outro, &tipo, &status, &elegivel)
	if errors.Is(e, pgx.ErrNoRows) {
		return Doacao{}, ErrNaoEncontrada
	}
	if e != nil {
		return Doacao{}, e
	}
	if dono != u && dono != outro {
		return Doacao{}, ErrConflito
	}
	// A chave de retomada continua válida depois do encerramento da doação.
	var operacaoID string
	var pedidoAnterior []byte
	e = tx.QueryRow(ctx, `SELECT doacao_id::text,itens FROM public.inicio_doacao WHERE id=$1::uuid AND usuario_id=$2::uuid AND conversa_id=$3::uuid`, n.ID, u, n.ConversaID).Scan(&operacaoID, &pedidoAnterior)
	if e == nil {
		var anteriores []ItemPedido
		if json.Unmarshal(pedidoAnterior, &anteriores) != nil || !mesmosItens(anteriores, n.Itens) {
			return Doacao{}, ErrConflito
		}
		return buscar(ctx, tx, u, operacaoID)
	}
	if !errors.Is(e, pgx.ErrNoRows) {
		return Doacao{}, e
	}
	var chaveUsada bool
	if e = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM public.inicio_doacao WHERE id=$1::uuid)`, n.ID).Scan(&chaveUsada); e != nil {
		return Doacao{}, e
	}
	if chaveUsada {
		return Doacao{}, ErrConflito
	}
	// Compatibilidade com chaves originais anteriores ao registro de retomadas.
	var id string
	e = tx.QueryRow(ctx, `SELECT id::text FROM public.doacao WHERE id=$1::uuid AND conversa_id=$2::uuid AND (doador_id=$3::uuid OR donatario_id=$3::uuid)`, n.ID, n.ConversaID, u).Scan(&id)
	if e == nil {
		d, e := buscar(ctx, tx, u, id)
		if e != nil {
			return d, e
		}
		pedido := map[string]int{}
		for _, i := range n.Itens {
			pedido[strings.ToLower(i.ID)] = i.Quantidade
		}
		if len(d.Itens) != len(pedido) {
			return d, ErrConflito
		}
		for _, i := range d.Itens {
			if pedido[i.ID] != i.Quantidade {
				return d, ErrConflito
			}
		}
		return d, nil
	}
	if !errors.Is(e, pgx.ErrNoRows) {
		return Doacao{}, e
	}
	e = tx.QueryRow(ctx, `SELECT id::text FROM public.doacao WHERE conversa_id=$1::uuid AND status NOT IN ('CONCLUIDA','CANCELADA')`, n.ConversaID).Scan(&id)
	if e == nil {
		if e = registrarInicio(ctx, tx, u, n, id); e != nil {
			return Doacao{}, e
		}
		d, err := buscar(ctx, tx, u, id)
		if err != nil {
			return d, err
		}
		return d, tx.Commit(ctx)
	}
	if !errors.Is(e, pgx.ErrNoRows) {
		return Doacao{}, e
	}
	if status != "ATIVA" || !elegivel {
		return Doacao{}, ErrConflito
	}
	var usado bool
	if e = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM public.doacao WHERE id=$1::uuid)`, n.ID).Scan(&usado); e != nil {
		return Doacao{}, e
	}
	if usado {
		return Doacao{}, ErrConflito
	}
	for _, i := range n.Itens {
		var disponivel int64
		e = tx.QueryRow(ctx, `SELECT ip.quantidade-COALESCE((SELECT SUM(di.quantidade) FROM public.item_doacao di JOIN public.doacao d ON d.id=di.doacao_id WHERE di.item_publicacao_id=ip.id AND d.status<>'CANCELADA'),0) FROM public.item_publicacao ip WHERE ip.id=$1::uuid AND ip.publicacao_id=$2::uuid`, i.ID, pub).Scan(&disponivel)
		if errors.Is(e, pgx.ErrNoRows) {
			return Doacao{}, ErrInvalido
		}
		if e != nil {
			return Doacao{}, e
		}
		if int64(i.Quantidade) > disponivel {
			return Doacao{}, ErrConflito
		}
	}
	anterior, e := publicacoes.SituacaoDoacao(ctx, tx, pub)
	if e != nil {
		return Doacao{}, e
	}
	doador, recebedor := u, outro
	if tipo == "oferta" {
		doador = dono
		recebedor = u
		if u == dono {
			recebedor = outro
		}
	} else {
		recebedor = dono
		if u == dono {
			doador = outro
		}
	}
	_, e = tx.Exec(ctx, `INSERT INTO public.doacao(id,publicacao_id,conversa_id,doador_id,donatario_id) VALUES($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid)`, n.ID, pub, n.ConversaID, doador, recebedor)
	if e != nil {
		var pgErr *pgconn.PgError
		if errors.As(e, &pgErr) && pgErr.Code == "23505" {
			return Doacao{}, ErrConflito
		}
		return Doacao{}, e
	}
	for _, i := range n.Itens {
		if _, e = tx.Exec(ctx, `INSERT INTO public.item_doacao(doacao_id,item_publicacao_id,quantidade) VALUES($1::uuid,$2::uuid,$3)`, n.ID, i.ID, i.Quantidade); e != nil {
			return Doacao{}, e
		}
	}
	if e = registrarInicio(ctx, tx, u, n, n.ID); e != nil {
		return Doacao{}, e
	}
	if e = publicacoes.RegistrarSituacaoDoacao(ctx, tx, pub, anterior); e != nil {
		return Doacao{}, e
	}
	d, e := buscar(ctx, tx, u, n.ID)
	if e != nil {
		return d, e
	}
	return d, tx.Commit(ctx)
}
func mesmosItens(a, b []ItemPedido) bool {
	if len(a) != len(b) {
		return false
	}
	mapa := map[string]int{}
	for _, i := range a {
		mapa[strings.ToLower(i.ID)] = i.Quantidade
	}
	for _, i := range b {
		if mapa[strings.ToLower(i.ID)] != i.Quantidade {
			return false
		}
	}
	return true
}
func registrarInicio(ctx context.Context, tx pgx.Tx, u string, n Inicio, id string) error {
	itens, e := json.Marshal(n.Itens)
	if e != nil {
		return e
	}
	_, e = tx.Exec(ctx, `INSERT INTO public.inicio_doacao(id,usuario_id,conversa_id,doacao_id,itens) VALUES($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::jsonb)`, n.ID, u, n.ConversaID, id, itens)
	return e
}
func transicao(atual, novo, u, doador, recebedor string) bool {
	if atual == "CONCLUIDA" || atual == "CANCELADA" {
		return false
	}
	if novo == "CANCELADA" {
		return true
	}
	return atual == "EM_NEGOCIACAO" && novo == "AGUARDANDO_ENTREGA" || atual == "AGUARDANDO_ENTREGA" && novo == "AGUARDANDO_CONFIRMACAO" && u == doador || atual == "AGUARDANDO_CONFIRMACAO" && novo == "CONCLUIDA" && u == recebedor
}
func (r *Repositorio) Alterar(ctx context.Context, u, id string, a Alteracao) (Doacao, error) {
	if !uuid.MatchString(id) {
		return Doacao{}, ErrNaoEncontrada
	}
	a.Observacao = strings.TrimSpace(a.Observacao)
	if len([]rune(a.Observacao)) > 1000 {
		return Doacao{}, ErrInvalido
	}
	tx, e := r.db.Begin(ctx)
	if e != nil {
		return Doacao{}, e
	}
	defer tx.Rollback(ctx)
	if e = conta(ctx, tx, u); e != nil {
		return Doacao{}, e
	}
	// Mesma ordem de locks do início e da edição/cancelamento da publicação.
	var pub string
	e = tx.QueryRow(ctx, `SELECT p.id::text FROM public.publicacao p JOIN public.doacao d ON d.publicacao_id=p.id WHERE d.id=$1::uuid AND (d.doador_id=$2::uuid OR d.donatario_id=$2::uuid) FOR UPDATE OF p`, id, u).Scan(&pub)
	if errors.Is(e, pgx.ErrNoRows) {
		return Doacao{}, ErrNaoEncontrada
	}
	if e != nil {
		return Doacao{}, e
	}
	d, e := buscar(ctx, tx, u, id)
	if e != nil {
		return d, e
	}
	if a.formaOmitida {
		a.FormaEntrega = d.FormaEntrega
	}
	if a.dataOmitida {
		a.DataCombinada = d.DataCombinada
	}
	if a.observacaoOmitida {
		a.Observacao = d.Observacao
	}
	if a.Status == d.Status && a.FormaEntrega == d.FormaEntrega && a.DataCombinada == d.DataCombinada && a.Observacao == d.Observacao {
		return d, nil
	}
	if a.StatusEsperado != d.Status || a.VersaoEsperada != d.Versao {
		return d, ErrConflito
	}
	if a.Status == d.Status {
		if d.Status != "EM_NEGOCIACAO" && d.Status != "AGUARDANDO_ENTREGA" {
			return d, ErrConflito
		}
	} else if !transicao(d.Status, a.Status, u, d.DoadorID, d.DonatarioID) {
		return d, ErrConflito
	}
	// O acordo só muda na negociação ou no ajuste, nunca junto da entrega ou cancelamento.
	podeAjustar := d.Status == "EM_NEGOCIACAO" && (a.Status == "EM_NEGOCIACAO" || a.Status == "AGUARDANDO_ENTREGA") || d.Status == "AGUARDANDO_ENTREGA" && a.Status == "AGUARDANDO_ENTREGA"
	if !podeAjustar && (a.FormaEntrega != d.FormaEntrega || a.DataCombinada != d.DataCombinada) {
		return d, ErrConflito
	}
	if a.Status == "AGUARDANDO_ENTREGA" || a.FormaEntrega != "" || a.DataCombinada != "" {
		if a.FormaEntrega != "Retirada combinada" && a.FormaEntrega != "Entrega combinada" {
			return d, ErrInvalido
		}
		data, err := time.Parse("2006-01-02", a.DataCombinada)
		if err != nil {
			return d, ErrInvalido
		}
		if a.DataCombinada != d.DataCombinada {
			loc, _ := time.LoadLocation("America/Sao_Paulo")
			hoje := time.Now().In(loc).Format("2006-01-02")
			if data.Format("2006-01-02") < hoje {
				return d, ErrInvalido
			}
		}
	}
	anterior, e := publicacoes.SituacaoDoacao(ctx, tx, pub)
	if e != nil {
		return d, e
	}
	_, e = tx.Exec(ctx, `UPDATE public.doacao SET versao=versao+1,status=$2::public.status_doacao,forma_entrega=NULLIF($3,''),data_combinada=NULLIF($4,'')::date,observacao=$5,confirmada_em=CASE WHEN $2='AGUARDANDO_ENTREGA' THEN COALESCE(confirmada_em,now()) ELSE confirmada_em END,concluida_em=CASE WHEN $2='CONCLUIDA' THEN now() ELSE concluida_em END WHERE id=$1::uuid`, id, a.Status, a.FormaEntrega, a.DataCombinada, strings.TrimSpace(a.Observacao))
	if e != nil {
		return d, e
	}
	// Arrecadação é derivada de itens de doações CONCLUIDAS; nunca incrementada duas vezes.
	if a.Status == "CONCLUIDA" {
		_, e = tx.Exec(ctx, `UPDATE public.publicacao p SET status='CONCLUIDA' WHERE p.id=$1::uuid AND p.status='ATIVA' AND NOT EXISTS(SELECT 1 FROM public.campanha c WHERE c.publicacao_id=p.id AND c.fim<(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date) AND NOT EXISTS(SELECT 1 FROM public.item_publicacao ip WHERE ip.publicacao_id=p.id AND ip.quantidade>COALESCE((SELECT SUM(di.quantidade) FROM public.item_doacao di JOIN public.doacao x ON x.id=di.doacao_id WHERE di.item_publicacao_id=ip.id AND x.status='CONCLUIDA'),0))`, pub)
		if e != nil {
			return d, e
		}
	}
	if e = publicacoes.RegistrarSituacaoDoacao(ctx, tx, pub, anterior); e != nil {
		return d, e
	}
	d, e = buscar(ctx, tx, u, id)
	if e != nil {
		return d, e
	}
	return d, tx.Commit(ctx)
}

// Decodificar rejeita identidades/papéis e campos desconhecidos.
func Decodificar(b []byte, v any) error {
	dec := json.NewDecoder(strings.NewReader(string(b)))
	dec.DisallowUnknownFields()
	if e := dec.Decode(v); e != nil {
		return ErrInvalido
	}
	var extra any
	if e := dec.Decode(&extra); e != io.EOF {
		return ErrInvalido
	}
	return nil
}

// Contexto permite selecionar itens inclusive ao autor, sem expor publicação privada a terceiros.
type Contexto struct {
	PublicacaoID string `json:"publicacao_id"`
	Titulo       string `json:"titulo"`
	Descricao    string `json:"descricao"`
	Itens        []Item `json:"itens"`
	DoacaoID     string `json:"doacao_id"`
}

func (r *Repositorio) Contexto(ctx context.Context, u, id string) (Contexto, error) {
	var c Contexto
	if !uuid.MatchString(id) {
		return c, ErrNaoEncontrada
	}
	tx, e := r.db.Begin(ctx)
	if e != nil {
		return c, e
	}
	defer tx.Rollback(ctx)
	if e = conta(ctx, tx, u); e != nil {
		return c, e
	}
	e = tx.QueryRow(ctx, `SELECT p.id::text,p.titulo,p.descricao,COALESCE((SELECT d.id::text FROM public.doacao d WHERE d.conversa_id=co.id AND d.status NOT IN ('CONCLUIDA','CANCELADA')),'') FROM public.conversa co JOIN public.conversa_participante cp ON cp.conversa_id=co.id AND cp.usuario_id=$2::uuid JOIN public.publicacao p ON p.id=co.publicacao_id WHERE co.id=$1::uuid`, id, u).Scan(&c.PublicacaoID, &c.Titulo, &c.Descricao, &c.DoacaoID)
	if errors.Is(e, pgx.ErrNoRows) {
		return c, ErrNaoEncontrada
	}
	if e != nil {
		return c, e
	}
	c.Itens = []Item{}
	rows, e := tx.Query(ctx, `SELECT ip.id::text,GREATEST(0,ip.quantidade-COALESCE((SELECT SUM(di.quantidade) FROM public.item_doacao di JOIN public.doacao d ON d.id=di.doacao_id WHERE di.item_publicacao_id=ip.id AND d.status<>'CANCELADA'),0))::int,it.nome,ip.unidade,cat.nome FROM public.item_publicacao ip JOIN public.item it ON it.id=ip.item_id JOIN public.categoria cat ON cat.id=it.categoria_id WHERE ip.publicacao_id=$1::uuid ORDER BY ip.id`, c.PublicacaoID)
	if e != nil {
		return c, e
	}
	defer rows.Close()
	for rows.Next() {
		var i Item
		if e = rows.Scan(&i.ID, &i.Quantidade, &i.Nome, &i.Unidade, &i.Categoria); e != nil {
			return c, e
		}
		c.Itens = append(c.Itens, i)
	}
	return c, rows.Err()
}
