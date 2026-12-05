package doacoes

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"os"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/conversas"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/oportunidades"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/jackc/pgx/v5/pgxpool"
)

func novoID() string {
	var b [16]byte
	if _, e := rand.Read(b[:]); e != nil {
		panic(e)
	}
	b[6] = (b[6] & 15) | 64
	b[8] = (b[8] & 63) | 128
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[:4], b[4:6], b[6:8], b[8:10], b[10:])
}
func TestTransicoes(t *testing.T) {
	for _, s := range []string{"EM_NEGOCIACAO", "AGUARDANDO_ENTREGA", "AGUARDANDO_CONFIRMACAO", "CONCLUIDA", "CANCELADA"} {
		for _, n := range []string{"EM_NEGOCIACAO", "AGUARDANDO_ENTREGA", "AGUARDANDO_CONFIRMACAO", "CONCLUIDA", "CANCELADA"} {
			for _, u := range []string{"doador", "recebedor"} {
				esperado := (s != "CONCLUIDA" && s != "CANCELADA" && n == "CANCELADA") || (s == "EM_NEGOCIACAO" && n == "AGUARDANDO_ENTREGA") || (s == "AGUARDANDO_ENTREGA" && n == "AGUARDANDO_CONFIRMACAO" && u == "doador") || (s == "AGUARDANDO_CONFIRMACAO" && n == "CONCLUIDA" && u == "recebedor")
				if transicao(s, n, u, "doador", "recebedor") != esperado {
					t.Fatalf("%s -> %s por %s", s, n, u)
				}
			}
		}
	}
}
func TestDecodificar(t *testing.T) {
	for _, b := range []string{`null {}`, `{} garbage`, `{"doador_id":"arbitrario"}`, `{"status":1}`} {
		var a Alteracao
		if Decodificar([]byte(b), &a) == nil {
			t.Errorf("aceitou %s", b)
		}
	}
}
func TestIntegracaoDoacoesPostgres(t *testing.T) {
	url := os.Getenv("BEMPROXIMO_TEST_DATABASE_URL")
	if url == "" {
		t.Skip("banco descartável não configurado")
	}
	if os.Getenv("BEMPROXIMO_TEST_DB_CONFIRM") != "sim" {
		t.Fatal("confirmação de banco descartável ausente")
	}
	cfg, e := pgxpool.ParseConfig(url)
	if e != nil {
		t.Fatal(e)
	}
	if cfg.ConnConfig.Database != "bemproximo_ci" || (cfg.ConnConfig.Host != "127.0.0.1" && cfg.ConnConfig.Host != "localhost") {
		t.Fatal("banco não permitido")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
	defer cancel()
	db, e := pgxpool.NewWithConfig(ctx, cfg)
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	usuario := func() string {
		id := novoID()
		email := id + "@example.org"
		if _, e = db.Exec(ctx, `INSERT INTO auth.users(id,email) VALUES($1::uuid,$2)`, id, email); e != nil {
			t.Fatal(e)
		}
		if _, e = db.Exec(ctx, `INSERT INTO public.usuario(id,email) VALUES($1::uuid,$2)`, id, email); e != nil {
			t.Fatal(e)
		}
		return id
	}
	dono, a, b, terceiro := usuario(), usuario(), usuario(), usuario()
	var categoria string
	if e = db.QueryRow(ctx, `SELECT id::text FROM public.categoria LIMIT 1`).Scan(&categoria); e != nil {
		t.Fatal(e)
	}
	pubRepo := publicacoes.NovoRepositorioPostgres(db)
	pubSvc := publicacoes.NovoServico(pubRepo)
	criar := func(tipo string, qtd int, fotos ...bool) publicacoes.Publicacao {
		t.Helper()
		extra := ""
		if tipo == "CAMPANHA" {
			extra = fmt.Sprintf(`,"inicio":%q,"fim":%q,"forma_entrega":"Retirada"`, time.Now().Format("2006-01-02"), time.Now().AddDate(0, 0, 2).Format("2006-01-02"))
		}
		body := fmt.Sprintf(`{"id":%q,"tipo":%q,"titulo":"Doação de arroz","descricao":"Itens para apoiar famílias próximas.","itens":[{"categoria_id":%q,"nome":"Arroz","quantidade":%d,"unidade":"kg"}]%s}`, novoID(), tipo, categoria, qtd, extra)
		if tipo == "NECESSIDADE" {
			body = strings.Replace(body, `"unidade":"kg"`, `"unidade":"kg","prioridade":"ALTA"`, 1)
		}
		if len(fotos) > 0 && fotos[0] {
			body = strings.Replace(body, `"titulo":`, `"fotos_pendentes":true,"titulo":`, 1)
		}
		p, _, e := pubSvc.Criar(ctx, dono, []byte(body))
		if e != nil {
			t.Fatal(e)
		}
		return p
	}
	chats := conversas.NovoServico(conversas.NovoRepositorioPostgres(db))
	abrir := func(u, p string) string {
		c, _, e := chats.Abrir(ctx, u, []byte(fmt.Sprintf(`{"publicacao_id":%q}`, p)))
		if e != nil {
			t.Fatal(e)
		}
		return c.ID
	}
	r := NovoRepositorio(db)
	inicio := func(c string, p publicacoes.Publicacao, q int) Inicio {
		return Inicio{ID: novoID(), ConversaID: c, Itens: []ItemPedido{{ID: p.Itens[0].ID, Quantidade: q}}}
	}
	atualizar := func(u string, d Doacao, s string) Doacao {
		t.Helper()
		a := Alteracao{VersaoEsperada: d.Versao, Status: s, StatusEsperado: d.Status, FormaEntrega: d.FormaEntrega, DataCombinada: d.DataCombinada, Observacao: d.Observacao}
		if s == "AGUARDANDO_ENTREGA" {
			a.FormaEntrega = "Retirada combinada"
			a.DataCombinada = time.Now().AddDate(0, 0, 1).Format("2006-01-02")
		}
		if s == "AGUARDANDO_CONFIRMACAO" || s == "CANCELADA" {
			body := fmt.Sprintf(`{"versao_esperada":%d,"status":%q,"status_esperado":%q}`, d.Versao, s, d.Status)
			if e := Decodificar([]byte(body), &a); e != nil {
				t.Fatal(e)
			}
		}
		n, e := r.Alterar(ctx, u, d.ID, a)
		if e != nil {
			t.Fatal(e)
		}
		if (s == "AGUARDANDO_CONFIRMACAO" || s == "CANCELADA") && (n.FormaEntrega != d.FormaEntrega || n.DataCombinada != d.DataCombinada) {
			t.Fatal("apagou combinação omitida")
		}
		return n
	}
	t.Run("envio inicial de fotos", func(t *testing.T) {
		testarFotosIniciaisDoacao(t, ctx, db, dono, a, criar, abrir, inicio)
	})
	t.Run("histórico de situações reais", func(t *testing.T) {
		anteriores := []string{dono, a, b}
		dono, a, b = usuario(), usuario(), usuario()
		defer func() { dono, a, b = anteriores[0], anteriores[1], anteriores[2] }()
		conferir := func(p publicacoes.Publicacao, estados ...string) {
			t.Helper()
			d, err := pubRepo.DetalharPropria(ctx, dono, p.ID)
			if err != nil || d.HistoricoParcial || len(d.Historico) != len(estados) {
				t.Fatalf("histórico: %+v %v", d, err)
			}
			vistos := map[string]bool{}
			for i, event := range d.Historico {
				if event.SituacaoNova == nil || *event.SituacaoNova != estados[i] || vistos[event.ID] {
					t.Fatalf("evento %d: %+v", i, event)
				}
				vistos[event.ID] = true
			}
		}
		for _, tipo := range []string{"OFERTA", "NECESSIDADE"} {
			p := criar(tipo, 10)
			ca, cb := abrir(a, p.ID), abrir(b, p.ID)
			na, nb := inicio(ca, p, 3), inicio(cb, p, 7)
			da, err := r.Iniciar(ctx, a, na)
			if err != nil {
				t.Fatal(err)
			}
			if _, err = r.Iniciar(ctx, a, na); err != nil {
				t.Fatal(err)
			}
			dbb, err := r.Iniciar(ctx, b, nb)
			if err != nil {
				t.Fatal(err)
			}
			conferir(p, "ATIVA", "EM_ANDAMENTO")
			if _, err = pubRepo.CancelarPropria(ctx, dono, p.ID); !errors.Is(err, publicacoes.ErrPublicacaoComDoacoes) {
				t.Fatalf("cancelamento durante doação: %v", err)
			}
			atualizar(a, da, "CANCELADA")
			conferir(p, "ATIVA", "EM_ANDAMENTO")
			atualizar(b, dbb, "CANCELADA")
			conferir(p, "ATIVA", "EM_ANDAMENTO", "ATIVA")
			nova := inicio(ca, p, 10)
			d, err := r.Iniciar(ctx, a, nova)
			if err != nil {
				t.Fatal(err)
			}
			conferir(p, "ATIVA", "EM_ANDAMENTO", "ATIVA", "EM_ANDAMENTO")
			d = atualizar(a, d, "AGUARDANDO_ENTREGA")
			d = atualizar(d.DoadorID, d, "AGUARDANDO_CONFIRMACAO")
			d = atualizar(d.DonatarioID, d, "CONCLUIDA")
			atualizar(d.DonatarioID, d, "CONCLUIDA")
			conferir(p, "ATIVA", "EM_ANDAMENTO", "ATIVA", "EM_ANDAMENTO", "CONCLUIDA")
		}
		p := criar("CAMPANHA", 2)
		d, err := r.Iniciar(ctx, a, inicio(abrir(a, p.ID), p, 2))
		if err != nil {
			t.Fatal(err)
		}
		conferir(p, "ATIVA")
		d = atualizar(a, d, "AGUARDANDO_ENTREGA")
		d = atualizar(d.DoadorID, d, "AGUARDANDO_CONFIRMACAO")
		atualizar(d.DonatarioID, d, "CONCLUIDA")
		conferir(p, "ATIVA", "CONCLUIDA")
		// Duas operações reais concorrentes compartilham um único evento de andamento.
		p = criar("OFERTA", 10)
		ca, cb := abrir(a, p.ID), abrir(b, p.ID)
		var wg sync.WaitGroup
		errs := make(chan error, 2)
		for _, n := range []struct{ u, c string }{{a, ca}, {b, cb}} {
			wg.Add(1)
			go func() { defer wg.Done(); _, err := r.Iniciar(ctx, n.u, inicio(n.c, p, 5)); errs <- err }()
		}
		wg.Wait()
		close(errs)
		for err := range errs {
			if err != nil {
				t.Fatal(err)
			}
		}
		conferir(p, "ATIVA", "EM_ANDAMENTO")
	})
	t.Run("falha no histórico reverte doação e reservas", func(t *testing.T) {
		p := criar("OFERTA", 2)
		n := inicio(abrir(a, p.ID), p, 1)
		_, err := db.Exec(ctx, fmt.Sprintf(`ALTER TABLE public.publicacao_evento ADD CONSTRAINT ci_223_falha CHECK (publicacao_id <> '%s'::uuid OR tipo <> 'SITUACAO') NOT VALID`, p.ID))
		if err != nil {
			t.Fatal(err)
		}
		defer db.Exec(ctx, "ALTER TABLE public.publicacao_evento DROP CONSTRAINT IF EXISTS ci_223_falha")
		if _, err = r.Iniciar(ctx, a, n); err == nil {
			t.Fatal("falha de log deveria abortar início")
		}
		var total int
		if err = db.QueryRow(ctx, `SELECT (SELECT count(*) FROM public.doacao WHERE publicacao_id=$1::uuid)+(SELECT count(*) FROM public.inicio_doacao WHERE id=$2::uuid)`, p.ID, n.ID).Scan(&total); err != nil || total != 0 {
			t.Fatalf("rollback doação: %d %v", total, err)
		}
		d, err := pubRepo.DetalharPropria(ctx, dono, p.ID)
		if err != nil || len(d.Historico) != 1 || d.DoacoesVinculadas {
			t.Fatalf("rollback histórico: %+v %v", d, err)
		}
		if _, err = db.Exec(ctx, "ALTER TABLE public.publicacao_evento DROP CONSTRAINT ci_223_falha"); err != nil {
			t.Fatal(err)
		}
		// Não reserva nem polui a lista do cenário seguinte: testar repetição em outro usuário.
	})
	t.Run("início e cancelamento concorrentes", func(t *testing.T) {
		p := criar("OFERTA", 2)
		n := inicio(abrir(a, p.ID), p, 1)
		inicioErr, cancelErr := make(chan error, 1), make(chan error, 1)
		go func() { _, err := r.Iniciar(ctx, a, n); inicioErr <- err }()
		go func() { _, err := pubRepo.CancelarPropria(ctx, dono, p.ID); cancelErr <- err }()
		ie, ce := <-inicioErr, <-cancelErr
		if (ie == nil) == (ce == nil) {
			t.Fatalf("operações incompatíveis: %v %v", ie, ce)
		}
		d, err := pubRepo.DetalharPropria(ctx, dono, p.ID)
		if err != nil || len(d.Historico) != 2 || d.HistoricoParcial {
			t.Fatalf("histórico concorrente: %+v %v", d, err)
		}
		esperado := "CANCELADA"
		if ie == nil {
			esperado = "EM_ANDAMENTO"
		}
		if d.Historico[1].SituacaoNova == nil || *d.Historico[1].SituacaoNova != esperado {
			t.Fatalf("situação: %+v", d.Historico)
		}
		// Isola a contagem histórica dos próximos cenários.
		if ie == nil {
			doacao, err := r.Buscar(ctx, a, n.ID)
			if err != nil {
				t.Fatal(err)
			}
			atualizar(a, doacao, "CANCELADA")
		}
	})
	t.Run("persistência autorização confirmação e repetição", func(t *testing.T) {
		p := criar("OFERTA", 10)
		c := abrir(a, p.ID)
		n := inicio(c, p, 3)
		d, e := r.Iniciar(ctx, a, n)
		if e != nil {
			t.Fatal(e)
		}
		if d.DoadorID != dono || d.DonatarioID != a {
			t.Fatal("papéis incorretos")
		}
		retomada := inicio(c, p, 2)
		repetida, e := r.Iniciar(ctx, dono, retomada)
		if e != nil || repetida.ID != d.ID {
			t.Fatal("não retomou operação", e)
		}
		if _, e = r.Buscar(ctx, terceiro, d.ID); !errors.Is(e, ErrNaoEncontrada) {
			t.Fatal("consulta alheia", e)
		}
		if _, e = r.Alterar(ctx, terceiro, d.ID, Alteracao{Status: "CANCELADA", StatusEsperado: d.Status}); !errors.Is(e, ErrNaoEncontrada) {
			t.Fatal("alteração alheia", e)
		}
		if _, e = r.Alterar(ctx, a, d.ID, Alteracao{VersaoEsperada: d.Versao, Status: "CONCLUIDA", StatusEsperado: d.Status}); !errors.Is(e, ErrConflito) {
			t.Fatal("pulou etapas", e)
		}
		d = atualizar(a, d, "AGUARDANDO_ENTREGA")
		if _, e = r.Alterar(ctx, a, d.ID, Alteracao{VersaoEsperada: d.Versao, Status: "AGUARDANDO_CONFIRMACAO", StatusEsperado: d.Status, FormaEntrega: d.FormaEntrega, DataCombinada: d.DataCombinada}); !errors.Is(e, ErrConflito) {
			t.Fatal("recebedor informou entrega", e)
		}
		d = atualizar(dono, d, "AGUARDANDO_CONFIRMACAO")
		d = atualizar(a, d, "CONCLUIDA")
		d = atualizar(a, d, "CONCLUIDA")
		if d.ConcluidaEm == nil {
			t.Fatal("sem data de conclusão")
		}
		lista, e := NovoRepositorio(db).Listar(ctx, a)
		encontrada := false
		for _, item := range lista {
			if item.ID == d.ID && item.Status == "CONCLUIDA" {
				encontrada = true
			}
		}
		if e != nil || !encontrada {
			t.Fatal("histórico não persistido", e)
		}
		if _, e = r.Iniciar(ctx, a, n); e != nil {
			t.Fatal("reenvio após conclusão", e)
		}
		reenvio, e := r.Iniciar(ctx, dono, retomada)
		if e != nil || reenvio.ID != d.ID {
			t.Fatal("retomada encerrada duplicou doação", e)
		}
		if _, e = r.Iniciar(ctx, terceiro, retomada); !errors.Is(e, ErrNaoEncontrada) {
			t.Fatal("retomada alheia", e)
		}
		nova, e := r.Iniciar(ctx, a, inicio(c, p, 7))
		if e != nil || nova.ID == d.ID {
			t.Fatal("nova operação não permitida", e)
		}
		nova = atualizar(a, nova, "CANCELADA")
		if _, e = r.Iniciar(ctx, a, inicio(c, p, 7)); e != nil {
			t.Fatal("cancelamento não liberou reserva", e)
		}
	})
	t.Run("concorrência por quantidade e retomada", func(t *testing.T) {
		p := criar("OFERTA", 1)
		ca, cb := abrir(a, p.ID), abrir(b, p.ID)
		var wg sync.WaitGroup
		resultados := make(chan error, 2)
		for _, par := range [][2]string{{a, ca}, {b, cb}} {
			wg.Add(1)
			go func(u, c string) { defer wg.Done(); _, e := r.Iniciar(ctx, u, inicio(c, p, 1)); resultados <- e }(par[0], par[1])
		}
		wg.Wait()
		close(resultados)
		sucessos := 0
		for e := range resultados {
			if e == nil {
				sucessos++
			} else if !errors.Is(e, ErrConflito) {
				t.Fatal(e)
			}
		}
		if sucessos != 1 {
			t.Fatalf("reservas concorrentes: %d", sucessos)
		}
	})
	t.Run("versão, datas históricas e confirmação concorrente", func(t *testing.T) {
		p := criar("OFERTA", 2)
		c := abrir(a, p.ID)
		n := inicio(c, p, 2)
		invalida := inicio(c, p, 0)
		if _, e = r.Iniciar(ctx, a, invalida); !errors.Is(e, ErrInvalido) {
			t.Fatal("quantidade zero", e)
		}
		d, e := r.Iniciar(ctx, a, n)
		if e != nil {
			t.Fatal(e)
		}
		diferente := n
		diferente.Itens = []ItemPedido{{ID: p.Itens[0].ID, Quantidade: 1}}
		if _, e = r.Iniciar(ctx, a, diferente); !errors.Is(e, ErrConflito) {
			t.Fatal("chave com conteúdo diferente", e)
		}
		if _, e = pubRepo.CancelarPropria(ctx, dono, p.ID); !errors.Is(e, publicacoes.ErrPublicacaoComDoacoes) {
			t.Fatal("cancelou publicação com reserva", e)
		}
		d = atualizar(a, d, "AGUARDANDO_ENTREGA")
		alteracao := Alteracao{VersaoEsperada: d.Versao, Status: d.Status, StatusEsperado: d.Status, FormaEntrega: "Entrega combinada", DataCombinada: d.DataCombinada}
		if _, e = r.Alterar(ctx, a, d.ID, alteracao); e != nil {
			t.Fatal(e)
		}
		alteracao.FormaEntrega = "Retirada combinada"
		if _, e = r.Alterar(ctx, a, d.ID, alteracao); !errors.Is(e, ErrConflito) {
			t.Fatal("sobrescreveu versão antiga", e)
		}
		// Fato histórico: uma combinação passada não impede registrar a entrega depois.
		if _, e = db.Exec(ctx, `UPDATE public.doacao SET data_combinada=(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date-1 WHERE id=$1::uuid`, d.ID); e != nil {
			t.Fatal(e)
		}
		d, e = r.Buscar(ctx, a, d.ID)
		if e != nil {
			t.Fatal(e)
		}
		d = atualizar(dono, d, "AGUARDANDO_CONFIRMACAO")
		confirmacao := Alteracao{VersaoEsperada: d.Versao, Status: "CONCLUIDA", StatusEsperado: d.Status, FormaEntrega: d.FormaEntrega, DataCombinada: d.DataCombinada}
		var wg sync.WaitGroup
		erros := make(chan error, 2)
		for k := 0; k < 2; k++ {
			wg.Add(1)
			go func() { defer wg.Done(); _, e := r.Alterar(ctx, a, d.ID, confirmacao); erros <- e }()
		}
		wg.Wait()
		close(erros)
		for e := range erros {
			if e != nil {
				t.Fatal(e)
			}
		}
		var total int
		var status string
		if e = db.QueryRow(ctx, `SELECT SUM(di.quantidade)::int FROM public.item_doacao di JOIN public.doacao d ON d.id=di.doacao_id WHERE d.publicacao_id=$1::uuid AND d.status='CONCLUIDA'`, p.ID).Scan(&total); e != nil {
			t.Fatal(e)
		}
		if e = db.QueryRow(ctx, `SELECT status::text FROM public.publicacao WHERE id=$1::uuid`, p.ID).Scan(&status); e != nil {
			t.Fatal(e)
		}
		if total != 2 || status != "CONCLUIDA" {
			t.Fatalf("conclusão duplicada ou publicação incorreta: %d %s", total, status)
		}
	})

	t.Run("entrega confirmação e cancelamento rejeitam alteração explícita do acordo", func(t *testing.T) {
		for _, caso := range [][2]string{{"EM_NEGOCIACAO", "CANCELADA"}, {"AGUARDANDO_ENTREGA", "AGUARDANDO_CONFIRMACAO"}, {"AGUARDANDO_ENTREGA", "CANCELADA"}, {"AGUARDANDO_CONFIRMACAO", "CONCLUIDA"}, {"AGUARDANDO_CONFIRMACAO", "CANCELADA"}} {
			t.Run(caso[0]+"_"+caso[1], func(t *testing.T) {
				p := criar("OFERTA", 5)
				c := abrir(a, p.ID)
				d, e := r.Iniciar(ctx, a, inicio(c, p, 2))
				if e != nil {
					t.Fatal(e)
				}
				acordo := Alteracao{VersaoEsperada: d.Versao, StatusEsperado: d.Status, Status: d.Status, FormaEntrega: "Retirada combinada", DataCombinada: time.Now().AddDate(0, 0, 2).Format("2006-01-02")}
				d, e = r.Alterar(ctx, a, d.ID, acordo)
				if e != nil {
					t.Fatal("ajuste permitido", e)
				}
				if caso[0] != "EM_NEGOCIACAO" {
					d = atualizar(a, d, "AGUARDANDO_ENTREGA")
				}
				if caso[0] == "AGUARDANDO_CONFIRMACAO" {
					d = atualizar(dono, d, "AGUARDANDO_CONFIRMACAO")
				}
				u := dono
				if caso[1] == "CONCLUIDA" {
					u = a
				}
				for _, campos := range [][2]string{{"", ""}, {"Entrega combinada", d.DataCombinada}, {d.FormaEntrega, time.Now().AddDate(0, 0, 4).Format("2006-01-02")}, {"", d.DataCombinada}, {d.FormaEntrega, ""}} {
					_, e = r.Alterar(ctx, u, d.ID, Alteracao{VersaoEsperada: d.Versao, StatusEsperado: d.Status, Status: caso[1], FormaEntrega: campos[0], DataCombinada: campos[1]})
					if !errors.Is(e, ErrConflito) {
						t.Fatalf("aceitou mudança de acordo %q: %v", campos, e)
					}
					atual, e := r.Buscar(ctx, a, d.ID)
					if e != nil || atual.Versao != d.Versao || atual.Status != d.Status || atual.FormaEntrega != d.FormaEntrega || atual.DataCombinada != d.DataCombinada {
						t.Fatalf("alterou registro após rejeição: %+v %v", atual, e)
					}
				}
				atual := atualizar(u, d, caso[1])
				if atual.FormaEntrega != d.FormaEntrega || atual.DataCombinada != d.DataCombinada {
					t.Fatal("não preservou acordo")
				}
			})
		}
	})

	t.Run("contadores públicos da campanha refletem reserva e conclusão sem duplicar", func(t *testing.T) {
		p := criar("CAMPANHA", 10)
		c := abrir(a, p.ID)
		n := inicio(c, p, 3)
		d, e := r.Iniciar(ctx, a, n)
		if e != nil {
			t.Fatal(e)
		}
		conferir := func(disponivel, arrecadado int) {
			t.Helper()
			o, e := oportunidades.NovoRepositorio(db).Detalhar(ctx, p.ID, "campanha")
			if e != nil || len(o.Itens) != 1 || o.Itens[0].Disponivel != disponivel || o.Itens[0].Arrecadado != arrecadado {
				t.Fatalf("contadores: %+v %v", o.Itens, e)
			}
		}
		conferir(7, 0)
		d = atualizar(a, d, "AGUARDANDO_ENTREGA")
		d = atualizar(a, d, "AGUARDANDO_CONFIRMACAO")
		d = atualizar(dono, d, "CONCLUIDA")
		atualizar(dono, d, "CONCLUIDA")
		conferir(7, 3)
		d, e = r.Iniciar(ctx, a, inicio(c, p, 2))
		if e != nil {
			t.Fatal(e)
		}
		conferir(5, 3)
		atualizar(a, d, "CANCELADA")
		conferir(7, 3)
	})

	t.Run("campanha expirada preserva operação e arrecadação", func(t *testing.T) {
		p := criar("CAMPANHA", 5)
		ca, cb := abrir(a, p.ID), abrir(b, p.ID)
		d, e := r.Iniciar(ctx, a, inicio(ca, p, 5))
		if e != nil {
			t.Fatal(e)
		}
		if _, e = db.Exec(ctx, `UPDATE public.campanha SET inicio=(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date-2,fim=(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date-1 WHERE publicacao_id=$1::uuid`, p.ID); e != nil {
			t.Fatal(e)
		}
		if _, e = r.Iniciar(ctx, b, inicio(cb, p, 1)); !errors.Is(e, ErrConflito) {
			t.Fatal("campanha expirada aceitou início", e)
		}
		if _, e = db.Exec(ctx, `UPDATE public.publicacao SET status='EXPIRADA' WHERE id=$1::uuid`, p.ID); e != nil {
			t.Fatal(e)
		}
		d = atualizar(a, d, "AGUARDANDO_ENTREGA")
		d = atualizar(a, d, "AGUARDANDO_CONFIRMACAO")
		d = atualizar(dono, d, "CONCLUIDA")
		atualizar(dono, d, "CONCLUIDA")
		detalhe, e := pubRepo.DetalharPropria(ctx, dono, p.ID)
		if e != nil || detalhe.Status != "EXPIRADA" || len(detalhe.Arrecadacao) != 1 || detalhe.Arrecadacao[0].Arrecadado != 5 || len(detalhe.Historico) != 2 || detalhe.HistoricoParcial || detalhe.Historico[1].SituacaoNova == nil || *detalhe.Historico[1].SituacaoNova != "EXPIRADA" {
			t.Fatalf("arrecadação ou expiração incorreta: %+v %v", detalhe, e)
		}
	})
}
