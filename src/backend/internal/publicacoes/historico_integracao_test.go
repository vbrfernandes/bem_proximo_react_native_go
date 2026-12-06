package publicacoes

import (
	"context"
	"errors"
	"fmt"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/database"
	"github.com/jackc/pgx/v5/pgxpool"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"
)

// Chamado pela suíte que exige banco local descartável e confirmação explícita.
func testarHistorico(t *testing.T, ctx context.Context, pool *pgxpool.Pool) {
	repo := NovoRepositorioPostgres(pool)
	dono := criarUsuarioCI(t, ctx, pool, "ATIVA")
	outro := criarUsuarioCI(t, ctx, pool, "ATIVA")
	criar := func(t *testing.T, tipo string) (string, []byte) {
		t.Helper()
		id := novoUUID(t)
		extra := ""
		if tipo == "CAMPANHA" {
			hoje := time.Now().In(fusoBrasilia).Format("2006-01-02")
			extra = fmt.Sprintf(`,"inicio":%q,"fim":%q,"forma_entrega":"Coleta"`, hoje, hoje)
		}
		dados := fmt.Sprintf(`"tipo":%q,"titulo":"Histórico verificável","descricao":"Publicação para testar eventos reais.","itens":[{"categoria_id":%q,"nome":"Arroz","quantidade":1,"unidade":"kg"}]%s`, tipo, categoriaValida, extra)
		if tipo == "NECESSIDADE" {
			dados = strings.Replace(dados, `"unidade":"kg"`, `"unidade":"kg","prioridade":"ALTA"`, 1)
		}
		for i := 0; i < 2; i++ {
			if _, _, err := NovoServico(repo).Criar(ctx, dono, []byte(fmt.Sprintf(`{"id":%q,%s}`, id, dados))); err != nil {
				t.Fatal(err)
			}
		}
		return id, []byte("{" + dados + "}")
	}
	detalhe := func(t *testing.T, id string) DetalheProprio {
		t.Helper()
		d, err := repo.DetalharPropria(ctx, dono, id)
		if err != nil {
			t.Fatal(err)
		}
		return d
	}
	for _, tipo := range []string{"OFERTA", "NECESSIDADE", "CAMPANHA"} {
		t.Run(tipo, func(t *testing.T) {
			id, corpo := criar(t, tipo)
			d := detalhe(t, id)
			if len(d.Historico) != 1 || d.HistoricoParcial || d.Historico[0].Tipo != "CRIACAO" || *d.Historico[0].StatusNovo != "ATIVA" || !d.Historico[0].RegistradoEm.Equal(d.CriadoEm) {
				t.Fatalf("criação: %+v", d)
			}
			if _, err := repo.AtualizarPropria(ctx, dono, id, corpo); err != nil {
				t.Fatal(err)
			}
			if len(detalhe(t, id).Historico) != 1 {
				t.Fatal("edição criou evento falso")
			}
			if _, err := repo.DetalharPropria(ctx, outro, id); !errors.Is(err, ErrPublicacaoPropriaNaoEncontrada) {
				t.Fatalf("vazamento: %v", err)
			}
			motivo := "Mudança de planejamento"
			var wg sync.WaitGroup
			falhas := make(chan error, 4)
			for i := 0; i < 4; i++ {
				wg.Add(1)
				go func() { defer wg.Done(); _, err := repo.CancelarPropria(ctx, dono, id, &motivo); falhas <- err }()
			}
			wg.Wait()
			close(falhas)
			for err := range falhas {
				if err != nil {
					t.Fatal(err)
				}
			}
			d = detalhe(t, id)
			if len(d.Historico) != 2 || d.HistoricoParcial {
				t.Fatalf("cancelamento: %+v", d.Historico)
			}
			e := d.Historico[1]
			if e.ID == d.Historico[0].ID || *e.StatusAnterior != "ATIVA" || *e.StatusNovo != "CANCELADA" || e.Motivo == nil || *e.Motivo != motivo {
				t.Fatalf("evento: %+v", e)
			}
		})
	}
	t.Run("rollback e estados repetidos", func(t *testing.T) {
		id, _ := criar(t, "OFERTA")
		tx, err := pool.Begin(ctx)
		if err != nil {
			t.Fatal(err)
		}
		defer tx.Rollback(ctx)
		if _, err = tx.Exec(ctx, `UPDATE public.publicacao SET status='PAUSADA' WHERE id=$1::uuid`, id); err != nil {
			t.Fatal(err)
		}
		if err = tx.Rollback(ctx); err != nil {
			t.Fatal(err)
		}
		if len(detalhe(t, id).Historico) != 1 {
			t.Fatal("evento escapou do rollback")
		}
		for _, s := range []string{"PAUSADA", "PAUSADA", "ATIVA", "PAUSADA", "CONCLUIDA"} {
			if _, err := pool.Exec(ctx, `UPDATE public.publicacao SET status=$2::public.status_publicacao WHERE id=$1::uuid`, id, s); err != nil {
				t.Fatal(err)
			}
		}
		d := detalhe(t, id)
		if len(d.Historico) != 5 || *d.Historico[1].StatusNovo != "PAUSADA" || *d.Historico[3].StatusNovo != "PAUSADA" {
			t.Fatalf("sequência: %+v", d.Historico)
		}
		novo := novoUUID(t)
		_, _, err = NovoServico(repo).Criar(ctx, dono, []byte(fmt.Sprintf(`{"id":%q,"tipo":"OFERTA","titulo":"Rollback atômico","descricao":"Categoria ausente deve reverter tudo.","itens":[{"categoria_id":%q,"nome":"Arroz","quantidade":1,"unidade":"kg"}]}`, novo, novoUUID(t))))
		if err == nil {
			t.Fatal("esperava falha")
		}
		contarLinhas(t, ctx, pool, `SELECT count(*) FROM public.publicacao_evento WHERE publicacao_id=$1::uuid`, novo, 0)
	})
	t.Run("falha de evento reverte status", func(t *testing.T) {
		id, _ := criar(t, "OFERTA")
		tx, err := pool.Begin(ctx)
		if err != nil {
			t.Fatal(err)
		}
		defer tx.Rollback(ctx)
		if _, err = tx.Exec(ctx, `ALTER TABLE public.publicacao_evento ADD CONSTRAINT ci_falha_evento CHECK (tipo <> 'STATUS') NOT VALID; SAVEPOINT operacao`); err != nil {
			t.Fatal(err)
		}
		if _, err = tx.Exec(ctx, `UPDATE public.publicacao SET status='CANCELADA' WHERE id=$1::uuid`, id); err == nil {
			t.Fatal("esperava falha no evento")
		}
		if _, err = tx.Exec(ctx, "ROLLBACK TO SAVEPOINT operacao"); err != nil {
			t.Fatal(err)
		}
		var status string
		if err = tx.QueryRow(ctx, "SELECT status::text FROM public.publicacao WHERE id=$1::uuid", id).Scan(&status); err != nil {
			t.Fatal(err)
		}
		eventos, err := buscarHistorico(ctx, tx, id)
		if err != nil || status != "ATIVA" || len(eventos) != 1 {
			t.Fatalf("atomicidade: %s %+v %v", status, eventos, err)
		}
	})
	t.Run("autorização e contexto", func(t *testing.T) {
		id, _ := criar(t, "OFERTA")
		for _, invalido := range []string{"invalido", novoUUID(t)} {
			if _, err := repo.DetalharPropria(ctx, dono, invalido); !errors.Is(err, ErrPublicacaoPropriaNaoEncontrada) {
				t.Fatalf("ID: %v", err)
			}
		}
		inativo := criarUsuarioCI(t, ctx, pool, "EXCLUIDA")
		if _, err := repo.DetalharPropria(ctx, inativo, id); !errors.Is(err, ErrContaInativa) {
			t.Fatalf("conta: %v", err)
		}
		cancelado, cancelar := context.WithCancel(ctx)
		cancelar()
		if _, err := repo.DetalharPropria(cancelado, dono, id); !errors.Is(err, context.Canceled) {
			t.Fatalf("contexto: %v", err)
		}
	})
	t.Run("expiração", func(t *testing.T) {
		id, _ := criar(t, "CAMPANHA")
		if _, err := pool.Exec(ctx, `UPDATE public.campanha SET inicio=(statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date-2,fim=(statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date-1 WHERE publicacao_id=$1::uuid`, id); err != nil {
			t.Fatal(err)
		}
		d := detalhe(t, id)
		if d.Status != "EXPIRADA" || !d.HistoricoParcial || len(d.Historico) != 1 {
			t.Fatalf("antes do job: %+v", d)
		}
		for i := 0; i < 2; i++ {
			if _, err := database.ExpirarCampanhas(ctx, pool); err != nil {
				t.Fatal(err)
			}
		}
		d = detalhe(t, id)
		if len(d.Historico) != 2 || d.HistoricoParcial || *d.Historico[1].StatusNovo != "EXPIRADA" {
			t.Fatalf("depois do job: %+v", d)
		}
	})
	t.Run("backfill real e privilégios", func(t *testing.T) {
		id, _ := criar(t, "OFERTA")
		tx, err := pool.Begin(ctx)
		if err != nil {
			t.Fatal(err)
		}
		defer tx.Rollback(ctx)
		if _, err = tx.Exec(ctx, `DROP TRIGGER trg_publicacao_evento ON public.publicacao; DROP FUNCTION public.registrar_publicacao_evento(); DROP TABLE public.publicacao_evento`); err != nil {
			t.Fatal(err)
		}
		if _, err = tx.Exec(ctx, `UPDATE public.publicacao SET status='PAUSADA' WHERE id=$1::uuid`, id); err != nil {
			t.Fatal(err)
		}
		caminhos, err := filepath.Glob("../../../supabase/migrations/*_historico_publicacao.sql")
		if err != nil || len(caminhos) != 1 {
			t.Fatalf("migration: %v %v", caminhos, err)
		}
		sql, err := os.ReadFile(caminhos[0])
		if err != nil {
			t.Fatal(err)
		}

		corpo := strings.TrimSpace(string(sql))

		if !strings.HasPrefix(corpo, "BEGIN;") ||
			!strings.HasSuffix(corpo, "COMMIT;") {
			t.Fatal("migration sem delimitadores de transação esperados")
		}

		corpo = strings.TrimPrefix(corpo, "BEGIN;")
		corpo = strings.TrimSuffix(corpo, "COMMIT;")
		corpo = strings.TrimSpace(corpo)

		if _, err = tx.Exec(ctx, corpo); err != nil {
			t.Fatal(err)
		}
		eventos, err := buscarHistorico(ctx, tx, id)
		if err != nil || len(eventos) != 1 || eventos[0].Tipo != "CRIACAO_LEGADA" || eventos[0].StatusNovo != nil {
			t.Fatalf("legado: %+v %v", eventos, err)
		}
		for _, role := range []string{"anon", "authenticated"} {
			var permitido bool
			err = tx.QueryRow(ctx, `SELECT has_table_privilege($1,'public.publicacao_evento','SELECT,INSERT,UPDATE,DELETE,TRUNCATE') OR has_sequence_privilege($1,'public.publicacao_evento_id_seq','USAGE,SELECT,UPDATE') OR has_function_privilege($1,'public.registrar_publicacao_evento()','EXECUTE')`, role).Scan(&permitido)
			if err != nil || permitido {
				t.Fatalf("privilégios %s: %v %v", role, permitido, err)
			}
			if _, err = tx.Exec(ctx, "SET LOCAL ROLE "+role+"; SAVEPOINT acesso"); err != nil {
				t.Fatal(err)
			}
			if _, err = tx.Exec(ctx, "SELECT * FROM public.publicacao_evento"); err == nil {
				t.Fatal("acesso direto indevido")
			}
			if _, err = tx.Exec(ctx, "ROLLBACK TO SAVEPOINT acesso; RESET ROLE"); err != nil {
				t.Fatal(err)
			}
		}
	})
}
