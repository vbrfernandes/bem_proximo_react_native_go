package feedback

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/oportunidades"
	"github.com/jackc/pgx/v5/pgxpool"
)

func novoID() string {
	var b [16]byte
	if _, e := rand.Read(b[:]); e != nil {
		panic(e)
	}
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[:4], b[4:6], b[6:8], b[8:10], b[10:])
}
func TestValidacao(t *testing.T) {
	id := novoID()
	for _, b := range []string{`null`, `{} {}`, `{"avaliador_id":"terceiro"}`, `{"nota":2.5}`, `{"nota":"5"}`} {
		var a Avaliacao
		if Decodificar([]byte(b), &a) == nil {
			t.Errorf("aceitou %s", b)
		}
	}
	for _, a := range []Avaliacao{
		{InstituicaoID: id, Nota: 0}, {InstituicaoID: id, Nota: 6}, {InstituicaoID: id, Nota: 5, Comentario: strings.Repeat("á", 2001)},
		{InstituicaoID: id, DoacaoID: id, Nota: 5}, {Nota: 5}, {InstituicaoID: "mock", Nota: 5},
		{InstituicaoID: id, Nota: 5, Feedback: []string{"Pontual"}}, {DoacaoID: id, Nota: 5, Feedback: []string{"Cordial", "Cordial"}},
	} {
		if normalizar(&a) == nil {
			t.Errorf("aceitou %+v", a)
		}
	}
	a := Avaliacao{DoacaoID: id, Nota: 5, Comentario: "  ótimo  ", Feedback: []string{"Pontual", "Cordial"}}
	if e := normalizar(&a); e != nil || a.Comentario != "ótimo" || a.Feedback[0] != "Cordial" {
		t.Fatal(a, e)
	}
}
func TestIntegracaoFeedbackPostgres(t *testing.T) {
	url := os.Getenv("BEMPROXIMO_TEST_DATABASE_URL")
	if url == "" {
		t.Skip("banco descartável não configurado")
	}
	if os.Getenv("BEMPROXIMO_TEST_DB_CONFIRM") != "sim" {
		t.Fatal("confirmação ausente")
	}
	cfg, e := pgxpool.ParseConfig(url)
	if e != nil {
		t.Fatal(e)
	}
	if cfg.ConnConfig.Database != "bemproximo_ci" || (cfg.ConnConfig.Host != "localhost" && cfg.ConnConfig.Host != "127.0.0.1") {
		t.Fatal("banco não permitido")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
	defer cancel()
	db, e := pgxpool.NewWithConfig(ctx, cfg)
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	exec := func(q string, args ...any) {
		t.Helper()
		if _, e := db.Exec(ctx, q, args...); e != nil {
			t.Fatal(e)
		}
	}
	usuario := func() string {
		id := novoID()
		exec(`INSERT INTO auth.users(id,email) VALUES($1::uuid,$2)`, id, id+"@example.org")
		exec(`INSERT INTO public.usuario(id,email) VALUES($1::uuid,$2)`, id, id+"@example.org")
		return id
	}
	autor, dono, terceiro := usuario(), usuario(), usuario()
	pub, d := novoID(), novoID()
	exec(`INSERT INTO public.usuario_cnpj(usuario_id,cnpj,razao_social,nome_fantasia) VALUES($1::uuid,$2,'Razão privada','Instituição teste')`, dono, fmt.Sprintf("%014d", time.Now().UnixNano()%100000000000000))
	exec(`INSERT INTO public.instituicao(usuario_cnpj_id,tipo_instituicao,nome_responsavel) VALUES($1::uuid,'ONG','Nome privado')`, dono)
	exec(`INSERT INTO public.publicacao(id,usuario_id,titulo,descricao) VALUES($1::uuid,$2::uuid,'Publicação','Descrição')`, pub, dono)
	exec(`INSERT INTO public.oferta(publicacao_id) VALUES($1::uuid)`, pub)
	exec(`INSERT INTO public.doacao(id,publicacao_id,doador_id,donatario_id,status) VALUES($1::uuid,$2::uuid,$3::uuid,$4::uuid,'EM_NEGOCIACAO')`, d, pub, dono, autor)
	r := NovoRepositorio(db)
	institucional := Avaliacao{InstituicaoID: dono, Nota: 5, Feedback: []string{"Boa organização", "Atendimento cordial"}}
	t.Run("institucional sem doação anterior e reenvio", func(t *testing.T) {
		c, e := r.Contexto(ctx, terceiro, Avaliacao{InstituicaoID: dono})
		if e != nil || !c.PodeAvaliar {
			t.Fatal(c, e)
		}
		resultado, e := r.Avaliar(ctx, terceiro, institucional)
		if e != nil {
			t.Fatal(e)
		}
		copia, e := NovoRepositorio(db).Avaliar(ctx, terceiro, institucional)
		if e != nil || copia.ID != resultado.ID {
			t.Fatal(copia, e)
		}
		c, e = r.Contexto(ctx, terceiro, Avaliacao{InstituicaoID: dono})
		if e != nil || c.PodeAvaliar || c.AvaliacaoID != resultado.ID || c.Avaliacao == nil || c.Avaliacao.Nota != 5 || len(c.Avaliacao.Feedback) != 2 {
			t.Fatal(c, e)
		}
		diferente := institucional
		diferente.Nota = 2
		if _, e = r.Avaliar(ctx, terceiro, diferente); !errors.Is(e, ErrConflito) {
			t.Fatal(e)
		}
		if _, e = r.Avaliar(ctx, dono, institucional); !errors.Is(e, ErrProibido) {
			t.Fatal("autoavaliação", e)
		}
		if _, e = r.Avaliar(ctx, autor, Avaliacao{InstituicaoID: terceiro, Nota: 4}); !errors.Is(e, ErrNaoEncontrado) {
			t.Fatal("não instituição", e)
		}
	})
	t.Run("doação concluída participante contraparte e concorrência", func(t *testing.T) {
		a := Avaliacao{DoacaoID: d, Nota: 4, Comentario: "Boa experiência", Feedback: []string{"Pontual", "Cordial"}}
		if _, e = r.Avaliar(ctx, autor, a); !errors.Is(e, ErrConflito) {
			t.Fatal("não concluída", e)
		}
		if _, e = r.Avaliar(ctx, terceiro, a); !errors.Is(e, ErrNaoEncontrado) {
			t.Fatal("terceiro", e)
		}
		exec(`UPDATE public.doacao SET status='CONCLUIDA',concluida_em=now() WHERE id=$1::uuid`, d)
		var wg sync.WaitGroup
		resultados := make(chan Resultado, 8)
		falhas := make(chan error, 8)
		for i := 0; i < 8; i++ {
			wg.Add(1)
			go func() { defer wg.Done(); v, e := r.Avaliar(ctx, autor, a); resultados <- v; falhas <- e }()
		}
		wg.Wait()
		close(resultados)
		close(falhas)
		for e := range falhas {
			if e != nil {
				t.Fatal(e)
			}
		}
		id := ""
		for v := range resultados {
			if id != "" && id != v.ID {
				t.Fatal("duplicou")
			}
			id = v.ID
		}
		var alvo, u string
		var feedback []string
		if e = db.QueryRow(ctx, `SELECT avaliado_id::text,avaliador_id::text,feedback FROM public.avaliacao WHERE id=$1::uuid`, id).Scan(&alvo, &u, &feedback); e != nil || alvo != dono || u != autor || len(feedback) != 2 {
			t.Fatal(alvo, u, feedback, e)
		}
		if _, e = r.Avaliar(ctx, dono, Avaliacao{DoacaoID: d, Nota: 3}); e != nil {
			t.Fatal("contraparte", e)
		}
		if _, e = r.Avaliar(ctx, autor, Avaliacao{DoacaoID: d, Nota: 2}); !errors.Is(e, ErrConflito) {
			t.Fatal(e)
		}
	})
	t.Run("denúncia real detalhes opcionais e acesso privado", func(t *testing.T) {
		entrada := Denuncia{PublicacaoID: pub, Motivo: Motivos[0]}
		var wg sync.WaitGroup
		ids := make(chan string, 6)
		falhas := make(chan error, 6)
		for i := 0; i < 6; i++ {
			wg.Add(1)
			go func() { defer wg.Done(); v, e := r.Denunciar(ctx, autor, entrada); ids <- v.ID; falhas <- e }()
		}
		wg.Wait()
		close(ids)
		close(falhas)
		for e := range falhas {
			if e != nil {
				t.Fatal(e)
			}
		}
		id := ""
		for v := range ids {
			if id != "" && id != v {
				t.Fatal("duplicou denúncia")
			}
			id = v
		}
		if _, e = r.Denunciar(ctx, dono, entrada); !errors.Is(e, ErrProibido) {
			t.Fatal("própria", e)
		}
		entrada.Motivo = "arbitrário"
		if _, e = r.Denunciar(ctx, autor, entrada); !errors.Is(e, ErrInvalido) {
			t.Fatal(e)
		}
		entrada.Motivo = Motivos[1]
		exec(`UPDATE public.publicacao SET status='CONCLUIDA' WHERE id=$1::uuid`, pub)
		repetida, e := r.Denunciar(ctx, autor, Denuncia{PublicacaoID: pub, Motivo: Motivos[0]})
		if e != nil || repetida.ID != id {
			t.Fatal("reenvio após encerramento não recuperou denúncia", e)
		}
		if _, e = r.Denunciar(ctx, terceiro, Denuncia{PublicacaoID: pub, Motivo: Motivos[0]}); !errors.Is(e, ErrNaoEncontrado) {
			t.Fatal("reenvio por outro autor", e)
		}
		if _, e = r.Denunciar(ctx, autor, entrada); !errors.Is(e, ErrNaoEncontrado) {
			t.Fatal("oculta", e)
		}
		entrada.DoacaoID = d
		if _, e = r.Denunciar(ctx, terceiro, entrada); !errors.Is(e, ErrNaoEncontrado) {
			t.Fatal("doação alheia", e)
		}
		if _, e = r.Denunciar(ctx, autor, entrada); e != nil {
			t.Fatal("publicação de doação própria", e)
		}
		entrada.DoacaoID = ""
		entrada.ConversaID = novoID()
		exec(`INSERT INTO public.conversa(id,publicacao_id) VALUES($1::uuid,$2::uuid)`, entrada.ConversaID, pub)
		exec(`INSERT INTO public.conversa_participante(conversa_id,usuario_id) VALUES($1::uuid,$2::uuid)`, entrada.ConversaID, autor)
		if _, e = r.Denunciar(ctx, terceiro, entrada); !errors.Is(e, ErrNaoEncontrado) {
			t.Fatal("conversa alheia", e)
		}
		entrada.Descricao = "Relato por conversa"
		if _, e = r.Denunciar(ctx, autor, entrada); e != nil {
			t.Fatal(e)
		}
		exec(`UPDATE public.publicacao SET status='ATIVA' WHERE id=$1::uuid`, pub)
		exec(`INSERT INTO public.campanha(publicacao_id,inicio,fim,forma_entrega) VALUES($1::uuid,current_date-3,current_date-2,'Entrega')`, pub)
		entrada.ConversaID = ""
		entrada.Descricao = "Campanha expirada"
		if _, e = r.Denunciar(ctx, autor, entrada); !errors.Is(e, ErrNaoEncontrado) {
			t.Fatal("expirada", e)
		}
	})
	t.Run("média global separada amostra privacidade e nova sessão", func(t *testing.T) {
		// 31 novos autores + o terceiro: a amostra recente contém 30, total é 32.
		for i := 0; i < 31; i++ {
			if _, e = r.Avaliar(ctx, usuario(), Avaliacao{InstituicaoID: dono, Nota: 1}); e != nil {
				t.Fatal(e)
			}
		}
		p, e := oportunidades.NovoRepositorio(db).ConsultarPerfilInstitucional(ctx, dono)
		if e != nil || p.TotalAvaliacoes != 32 || p.MediaAvaliacoes == nil || *p.MediaAvaliacoes != 1.125 || len(p.Avaliacoes) != 30 {
			t.Fatal(p, e)
		}
		b, _ := json.Marshal(p)
		for _, segredo := range []string{"avaliador_id", "Nome privado", "Razão privada", terceiro, autor, "usuario_id", "Relato por conversa"} {
			if strings.Contains(string(b), segredo) {
				t.Fatal("vazamento", segredo)
			}
		}
		exec(`UPDATE public.usuario SET status='EXCLUIDA' WHERE id=$1::uuid`, terceiro)
		p, e = oportunidades.NovoRepositorio(db).ConsultarPerfilInstitucional(ctx, dono)
		if e != nil || p.TotalAvaliacoes != 31 || *p.MediaAvaliacoes != 1 {
			t.Fatal(p, e)
		}
		if _, e = r.Avaliar(ctx, terceiro, institucional); !errors.Is(e, ErrProibido) {
			t.Fatal("conta excluída", e)
		}
		exec(`UPDATE public.usuario SET status='EXCLUIDA' WHERE id=$1::uuid`, dono)
		if _, e = r.Avaliar(ctx, autor, institucional); !errors.Is(e, ErrNaoEncontrado) {
			t.Fatal("instituição excluída", e)
		}
	})
	t.Run("RLS e privilégios", func(t *testing.T) {
		for _, tabela := range []string{"avaliacao", "denuncia"} {
			var rls, priv bool
			if e = db.QueryRow(ctx, `SELECT relrowsecurity,has_table_privilege('authenticated',oid,'SELECT,INSERT,UPDATE,DELETE') FROM pg_class WHERE oid=$1::regclass`, "public."+tabela).Scan(&rls, &priv); e != nil || !rls || priv {
				t.Fatal(tabela, rls, priv, e)
			}
		}
	})
}
