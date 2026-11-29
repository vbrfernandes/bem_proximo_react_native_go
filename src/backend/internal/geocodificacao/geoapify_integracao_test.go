package geocodificacao

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

func TestIntegracaoGeoapifyCotaPostgres(t *testing.T) {
	raw := os.Getenv("BEMPROXIMO_TEST_DATABASE_URL")
	if raw == "" {
		t.Skip("PostgreSQL descartável não informado")
	}
	cfg, err := pgxpool.ParseConfig(raw)
	if err != nil {
		t.Fatal(err)
	}
	if os.Getenv("BEMPROXIMO_TEST_DB_CONFIRM") != "sim" || (cfg.ConnConfig.Host != "localhost" && cfg.ConnConfig.Host != "127.0.0.1") || cfg.ConnConfig.Database != "bemproximo_ci" {
		t.Fatal("requer banco local descartável confirmado")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()
	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	exec := func(q string, args ...any) {
		t.Helper()
		if _, err := pool.Exec(ctx, q, args...); err != nil {
			t.Fatal(err)
		}
	}
	const conta = "550e8400-e29b-41d4-a716-446655442230"
	const endereco = "550e8400-e29b-41d4-a716-446655442231"
	exec(`DELETE FROM public.geocodificacao_cota WHERE provedor='geoapify'`)
	defer func() {
		_, _ = pool.Exec(context.Background(), `DELETE FROM auth.users WHERE id=$1::uuid`, conta)
		_, _ = pool.Exec(context.Background(), `DELETE FROM public.geocodificacao_cota WHERE provedor='geoapify'`)
	}()
	reserva := func(limite int) bool {
		t.Helper()
		ok, err := reservarCota(ctx, pool, limite)
		if err != nil {
			t.Fatal(err)
		}
		return ok
	}
	if !reserva(2) {
		t.Fatal("primeira reserva recusada")
	}
	if reserva(2) {
		t.Fatal("limite de frequência não aplicado")
	}
	exec(`UPDATE public.geocodificacao_cota SET ultima_solicitacao=clock_timestamp()-interval '2 seconds'`)
	if !reserva(2) {
		t.Fatal("segunda reserva recusada")
	}
	exec(`UPDATE public.geocodificacao_cota SET ultima_solicitacao=clock_timestamp()-interval '2 seconds'`)
	if reserva(2) {
		t.Fatal("cota diária excedida")
	}
	exec(`INSERT INTO auth.users(id,email) VALUES($1::uuid,'cota-geoapify@example.org')`, conta)
	exec(`INSERT INTO public.usuario(id,email) VALUES($1::uuid,'cota-geoapify@example.org')`, conta)
	exec(`INSERT INTO public.endereco(id,usuario_id,bairro,cidade,estado,geocodificar_apos) VALUES($1::uuid,$2::uuid,'Centro','Cidade CI','MG',now()-interval '2 days')`, endereco, conta)
	chamadas := 0
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { chamadas++; w.WriteHeader(500) }))
	defer srv.Close()
	c, _ := NovoClienteConfigurado("", "", "chave-teste", "2")
	c.URL = srv.URL
	c.HTTP = srv.Client()
	if err := Processar(ctx, pool, c); err != nil {
		t.Fatal(err)
	}
	if chamadas != 0 {
		t.Fatal("worker fez chamada após esgotar cota")
	}
	var pendente bool
	if err := pool.QueryRow(ctx, `SELECT geocodificado_em IS NULL AND latitude IS NULL FROM public.endereco WHERE id=$1::uuid`, endereco).Scan(&pendente); err != nil || !pendente {
		t.Fatal("cota deve preservar fila sem ponto fictício")
	}
	t.Run("reserva permanece contabilizada após falha ao persistir endereço", func(t *testing.T) {
		exec := func(q string, args ...any) {
			t.Helper()
			if _, err := pool.Exec(ctx, q, args...); err != nil {
				t.Fatal(err)
			}
		}
		exec(`DELETE FROM public.geocodificacao_cota WHERE provedor='geoapify'`)
		exec(`UPDATE public.endereco SET cep='30130003',logradouro='Rua CI',numero='123' WHERE id=$1::uuid`, endereco)
		// A edição geográfica reenfileira para now(); priorizar a fixture numa escrita separada.
		exec(`UPDATE public.endereco SET geocodificar_apos=now()-interval '10 days' WHERE id=$1::uuid`, endereco)
		exec(`CREATE FUNCTION public.ci_falhar_geocodificacao() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'falha simulada após HTTP'; END $$`)
		exec(`CREATE TRIGGER ci_falha_geocodificacao BEFORE UPDATE OF geocodificado_em ON public.endereco FOR EACH ROW EXECUTE FUNCTION public.ci_falhar_geocodificacao()`)
		defer func() {
			exec(`DROP TRIGGER ci_falha_geocodificacao ON public.endereco`)
			exec(`DROP FUNCTION public.ci_falhar_geocodificacao()`)
		}()
		chamadas := 0
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			chamadas++
			w.Header().Set("Content-Type", "application/json")
			w.Write([]byte(`{"results":[{"country_code":"br","result_type":"building","housenumber":"123","lat":-19.9,"lon":-43.9,"rank":{"confidence":1,"confidence_building_level":1}}]}`))
		}))
		defer srv.Close()
		cliente, _ := NovoClienteConfigurado("", "", "chave-teste", "2")
		cliente.URL = srv.URL
		cliente.HTTP = srv.Client()
		if err := Processar(ctx, pool, cliente); err == nil {
			t.Fatal("não simulou falha de persistência")
		}
		var total int
		if err := pool.QueryRow(ctx, `SELECT solicitacoes FROM public.geocodificacao_cota WHERE provedor='geoapify'`).Scan(&total); err != nil || total != 1 || chamadas != 1 {
			t.Fatalf("reserva perdida: total=%d HTTP=%d erro=%v", total, chamadas, err)
		}
		if err := pool.QueryRow(ctx, `SELECT geocodificado_em IS NULL AND latitude IS NULL FROM public.endereco WHERE id=$1::uuid`, endereco).Scan(&pendente); err != nil || !pendente {
			t.Fatal("endereço não sofreu rollback", err)
		}
	})

	var acesso bool
	if err := pool.QueryRow(ctx, `SELECT has_table_privilege('authenticated','public.geocodificacao_cota','SELECT') OR has_table_privilege('anon','public.geocodificacao_cota','UPDATE')`).Scan(&acesso); err != nil || acesso {
		t.Fatal("cota operacional exposta pela Data API")
	}
}
