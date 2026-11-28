// Package feedback persiste denúncias e avaliações com autoria da sessão (#226).
package feedback

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"reflect"
	"regexp"
	"sort"
	"strings"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrInvalido      = errors.New("dados inválidos")
	ErrNaoEncontrado = errors.New("alvo indisponível")
	ErrProibido      = errors.New("conta ou autor não elegível")
	ErrConflito      = errors.New("avaliação existente ou doação não concluída")
	uuid             = regexp.MustCompile(`(?i)^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`)
)
var Motivos = []string{"Suspeita de golpe", "Conteúdo inadequado", "Informação falsa ou desatualizada", "Item não permitido", "Outro"}
var OpcoesDoacao = []string{"Pontual", "Cordial", "Item como descrito", "Combinou bem"}
var OpcoesInstituicao = []string{"Atendimento cordial", "Informações claras", "Boa organização"}

type Avaliacao struct {
	DoacaoID      string   `json:"doacao_id,omitempty"`
	InstituicaoID string   `json:"instituicao_id,omitempty"`
	Nota          int      `json:"nota"`
	Comentario    string   `json:"comentario"`
	Feedback      []string `json:"feedback"`
}
type Denuncia struct {
	PublicacaoID string `json:"publicacao_id"`
	// Uma conversa/doação permite denunciar sua publicação mesmo após concluída.
	ConversaID string `json:"conversa_id,omitempty"`
	DoacaoID   string `json:"doacao_id,omitempty"`
	Motivo     string `json:"motivo"`
	Descricao  string `json:"descricao"`
}
type Resultado struct {
	ID string `json:"id"`
}
type AvaliacaoRegistrada struct {
	ID         string   `json:"id"`
	Nota       int      `json:"nota"`
	Comentario string   `json:"comentario"`
	Feedback   []string `json:"feedback"`
}
type Contexto struct {
	PodeAvaliar bool                 `json:"pode_avaliar"`
	AvaliacaoID string               `json:"avaliacao_id,omitempty"`
	Avaliacao   *AvaliacaoRegistrada `json:"avaliacao,omitempty"`
}
type Repositorio struct{ db *pgxpool.Pool }

func NovoRepositorio(db *pgxpool.Pool) *Repositorio { return &Repositorio{db} }
func Decodificar(b []byte, v any) error {
	if strings.TrimSpace(string(b)) == "null" {
		return ErrInvalido
	}
	d := json.NewDecoder(strings.NewReader(string(b)))
	d.DisallowUnknownFields()
	if d.Decode(v) != nil {
		return ErrInvalido
	}
	if d.Decode(new(any)) != io.EOF {
		return ErrInvalido
	}
	return nil
}
func contem(itens []string, valor string) bool {
	for _, s := range itens {
		if s == valor {
			return true
		}
	}
	return false
}
func normalizar(a *Avaliacao) error {
	a.Comentario = strings.TrimSpace(a.Comentario)
	if a.Nota < 1 || a.Nota > 5 || utf8.RuneCountInString(a.Comentario) > 2000 || strings.ContainsRune(a.Comentario, 0) {
		return ErrInvalido
	}
	if (a.DoacaoID == "") == (a.InstituicaoID == "") {
		return ErrInvalido
	}
	opcoes := OpcoesInstituicao
	if a.DoacaoID != "" {
		if !uuid.MatchString(a.DoacaoID) {
			return ErrInvalido
		}
		opcoes = OpcoesDoacao
	} else if !uuid.MatchString(a.InstituicaoID) {
		return ErrInvalido
	}
	vistos := map[string]bool{}
	for _, s := range a.Feedback {
		if !contem(opcoes, s) || vistos[s] {
			return ErrInvalido
		}
		vistos[s] = true
	}
	if a.Feedback == nil {
		a.Feedback = []string{}
	}
	sort.Strings(a.Feedback)
	return nil
}
func ativa(ctx context.Context, tx pgx.Tx, u string) error {
	if !uuid.MatchString(u) {
		return ErrProibido
	}
	var id string
	e := tx.QueryRow(ctx, `SELECT id::text FROM public.usuario WHERE id=$1::uuid AND status='ATIVA' FOR SHARE`, u).Scan(&id)
	if errors.Is(e, pgx.ErrNoRows) {
		return ErrProibido
	}
	return e
}

// Serializa reenvios do mesmo autor/alvo; índices únicos são a segunda proteção.
func travar(ctx context.Context, tx pgx.Tx, chave string) error {
	_, e := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(hashtextextended($1,0))`, chave)
	return e
}
func alvoAvaliacao(ctx context.Context, tx pgx.Tx, u string, a Avaliacao) (string, bool, error) {
	if a.DoacaoID != "" {
		var contraparte, status string
		e := tx.QueryRow(ctx, `SELECT CASE WHEN doador_id=$2::uuid THEN donatario_id ELSE doador_id END::text,status::text FROM public.doacao WHERE id=$1::uuid AND (doador_id=$2::uuid OR donatario_id=$2::uuid) FOR SHARE`, a.DoacaoID, u).Scan(&contraparte, &status)
		if errors.Is(e, pgx.ErrNoRows) {
			return "", false, ErrNaoEncontrado
		}
		if e != nil {
			return "", false, e
		}
		if e = ativa(ctx, tx, contraparte); e != nil {
			if errors.Is(e, ErrProibido) {
				e = ErrNaoEncontrado
			}
			return "", false, e
		}
		return contraparte, status == "CONCLUIDA", nil
	}
	var id string
	e := tx.QueryRow(ctx, `SELECT i.usuario_cnpj_id::text FROM public.instituicao i JOIN public.usuario u ON u.id=i.usuario_cnpj_id WHERE i.usuario_cnpj_id=$1::uuid AND u.status='ATIVA' FOR SHARE OF u`, a.InstituicaoID).Scan(&id)
	if errors.Is(e, pgx.ErrNoRows) {
		return "", false, ErrNaoEncontrado
	}
	if e != nil {
		return "", false, e
	}
	if strings.EqualFold(id, u) {
		return "", false, ErrProibido
	}
	return id, true, nil
}
func existente(ctx context.Context, tx pgx.Tx, u, alvo string, a Avaliacao) (Resultado, Avaliacao, error) {
	var r Resultado
	var anterior Avaliacao
	e := tx.QueryRow(ctx, `SELECT id::text,nota,COALESCE(comentario,''),feedback FROM public.avaliacao WHERE avaliador_id=$1::uuid AND avaliado_id=$2::uuid AND doacao_id IS NOT DISTINCT FROM $3::uuid`, u, alvo, nullable(a.DoacaoID)).Scan(&r.ID, &anterior.Nota, &anterior.Comentario, &anterior.Feedback)
	sort.Strings(anterior.Feedback)
	return r, anterior, e
}
func nullable(s string) any {
	if s == "" {
		return nil
	}
	return s
}
func (r *Repositorio) Avaliar(ctx context.Context, u string, a Avaliacao) (Resultado, error) {
	if e := normalizar(&a); e != nil {
		return Resultado{}, e
	}
	tx, e := r.db.Begin(ctx)
	if e != nil {
		return Resultado{}, e
	}
	defer tx.Rollback(ctx)
	if e = ativa(ctx, tx, u); e != nil {
		return Resultado{}, e
	}
	if e = travar(ctx, tx, "avaliacao:"+strings.ToLower(u+":"+a.DoacaoID+":"+a.InstituicaoID)); e != nil {
		return Resultado{}, e
	}
	alvo, elegivel, e := alvoAvaliacao(ctx, tx, u, a)
	if e != nil {
		return Resultado{}, e
	}
	if !elegivel {
		return Resultado{}, ErrConflito
	}
	resultado, anterior, e := existente(ctx, tx, u, alvo, a)
	if e == nil {
		if anterior.Nota != a.Nota || anterior.Comentario != a.Comentario || !reflect.DeepEqual(anterior.Feedback, a.Feedback) {
			return Resultado{}, ErrConflito
		}
		return resultado, tx.Commit(ctx)
	}
	if !errors.Is(e, pgx.ErrNoRows) {
		return Resultado{}, e
	}
	e = tx.QueryRow(ctx, `INSERT INTO public.avaliacao(avaliador_id,avaliado_id,doacao_id,nota,comentario,feedback) VALUES($1::uuid,$2::uuid,$3::uuid,$4,NULLIF($5,''),$6) RETURNING id::text`, u, alvo, nullable(a.DoacaoID), a.Nota, a.Comentario, a.Feedback).Scan(&resultado.ID)
	if e != nil {
		return Resultado{}, e
	}
	return resultado, tx.Commit(ctx)
}
func (r *Repositorio) Contexto(ctx context.Context, u string, a Avaliacao) (Contexto, error) {
	a.Nota = 1
	if e := normalizar(&a); e != nil {
		return Contexto{}, e
	}
	tx, e := r.db.Begin(ctx)
	if e != nil {
		return Contexto{}, e
	}
	defer tx.Rollback(ctx)
	if e = ativa(ctx, tx, u); e != nil {
		return Contexto{}, e
	}
	alvo, elegivel, e := alvoAvaliacao(ctx, tx, u, a)
	if e != nil {
		return Contexto{}, e
	}
	anterior, dados, e := existente(ctx, tx, u, alvo, a)
	if e != nil && !errors.Is(e, pgx.ErrNoRows) {
		return Contexto{}, e
	}
	c := Contexto{PodeAvaliar: elegivel && anterior.ID == "", AvaliacaoID: anterior.ID}
	if anterior.ID != "" {
		c.Avaliacao = &AvaliacaoRegistrada{ID: anterior.ID, Nota: dados.Nota, Comentario: dados.Comentario, Feedback: dados.Feedback}
	}
	return c, nil
}
func (r *Repositorio) Denunciar(ctx context.Context, u string, d Denuncia) (Resultado, error) {
	d.Descricao = strings.TrimSpace(d.Descricao)
	if !uuid.MatchString(d.PublicacaoID) || !contem(Motivos, d.Motivo) || utf8.RuneCountInString(d.Descricao) > 2000 || strings.ContainsRune(d.Descricao, 0) || (d.ConversaID != "" && !uuid.MatchString(d.ConversaID)) || (d.DoacaoID != "" && !uuid.MatchString(d.DoacaoID)) || (d.ConversaID != "" && d.DoacaoID != "") {
		return Resultado{}, ErrInvalido
	}
	tx, e := r.db.Begin(ctx)
	if e != nil {
		return Resultado{}, e
	}
	defer tx.Rollback(ctx)
	if e = ativa(ctx, tx, u); e != nil {
		return Resultado{}, e
	}
	if e = travar(ctx, tx, "denuncia:"+strings.ToLower(u+":"+d.PublicacaoID)); e != nil {
		return Resultado{}, e
	}
	var dono string
	var publica bool
	e = tx.QueryRow(ctx, `SELECT p.usuario_id::text,p.status='ATIVA' AND (EXISTS(SELECT 1 FROM public.oferta o WHERE o.publicacao_id=p.id) OR EXISTS(SELECT 1 FROM public.necessidade n WHERE n.publicacao_id=p.id) OR EXISTS(SELECT 1 FROM public.campanha ca WHERE ca.publicacao_id=p.id)) AND NOT EXISTS(SELECT 1 FROM public.campanha ca WHERE ca.publicacao_id=p.id AND ca.fim<(statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date) FROM public.publicacao p JOIN public.usuario u ON u.id=p.usuario_id AND u.status='ATIVA' WHERE p.id=$1::uuid FOR SHARE OF p,u`, d.PublicacaoID).Scan(&dono, &publica)
	if errors.Is(e, pgx.ErrNoRows) {
		return Resultado{}, ErrNaoEncontrado
	}
	if e != nil {
		return Resultado{}, e
	}
	if strings.EqualFold(dono, u) {
		return Resultado{}, ErrProibido
	}
	// Contexto privado é verificado mesmo quando a publicação está visível.
	if d.ConversaID != "" || d.DoacaoID != "" {
		var pertence bool
		if d.ConversaID != "" {
			e = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM public.conversa c JOIN public.conversa_participante cp ON cp.conversa_id=c.id WHERE c.id=$1::uuid AND c.publicacao_id=$2::uuid AND cp.usuario_id=$3::uuid)`, d.ConversaID, d.PublicacaoID, u).Scan(&pertence)
		} else {
			e = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM public.doacao WHERE id=$1::uuid AND publicacao_id=$2::uuid AND (doador_id=$3::uuid OR donatario_id=$3::uuid))`, d.DoacaoID, d.PublicacaoID, u).Scan(&pertence)
		}
		if e != nil {
			return Resultado{}, e
		}
		if !pertence {
			return Resultado{}, ErrNaoEncontrado
		}
		publica = true
	}
	if !publica {
		return Resultado{}, ErrNaoEncontrado
	}
	var resultado Resultado
	e = tx.QueryRow(ctx, `SELECT id::text FROM public.denuncia WHERE usuario_id=$1::uuid AND publicacao_id=$2::uuid AND motivo=$3 AND descricao=$4 ORDER BY criada_em,id LIMIT 1`, u, d.PublicacaoID, d.Motivo, d.Descricao).Scan(&resultado.ID)
	if e == nil {
		return resultado, tx.Commit(ctx)
	}
	if !errors.Is(e, pgx.ErrNoRows) {
		return Resultado{}, e
	}
	e = tx.QueryRow(ctx, `INSERT INTO public.denuncia(usuario_id,publicacao_id,motivo,descricao) VALUES($1::uuid,$2::uuid,$3,$4) RETURNING id::text`, u, d.PublicacaoID, d.Motivo, d.Descricao).Scan(&resultado.ID)
	if e != nil {
		return Resultado{}, e
	}
	return resultado, tx.Commit(ctx)
}
