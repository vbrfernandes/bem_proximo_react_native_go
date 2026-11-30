package httpapi

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/geocodificacao"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/oportunidades"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

func TestIntegracaoLocalizacaoPostgres(t *testing.T) {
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
	ctx, cancel := context.WithTimeout(context.Background(), 40*time.Second)
	defer cancel()
	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	const pessoa = "550e8400-e29b-41d4-a716-446655442201"
	const instituicao = "550e8400-e29b-41d4-a716-446655442202"
	const endereco = "550e8400-e29b-41d4-a716-446655442203"
	const enderecoI = "550e8400-e29b-41d4-a716-446655442204"
	ids := []string{"550e8400-e29b-41d4-a716-446655442205", "550e8400-e29b-41d4-a716-446655442206", "550e8400-e29b-41d4-a716-446655442207"}
	exec := func(sql string, args ...any) {
		t.Helper()
		if _, err := pool.Exec(ctx, sql, args...); err != nil {
			t.Fatal(err)
		}
	}
	defer func() {
		_, _ = pool.Exec(context.Background(), `DELETE FROM auth.users WHERE id IN ($1::uuid,$2::uuid)`, pessoa, instituicao)
	}()
	for i, id := range []string{pessoa, instituicao} {
		exec(`INSERT INTO auth.users(id,email) VALUES($1::uuid,$2)`, id, fmt.Sprintf("localizacao%d@example.org", i))
		exec(`INSERT INTO public.usuario(id,email) VALUES($1::uuid,$2)`, id, fmt.Sprintf("localizacao%d@example.org", i))
	}
	exec(`INSERT INTO public.usuario_cnpj(usuario_id,cnpj,razao_social,nome_fantasia) VALUES($1::uuid,'12345678000197','Instituição CI 220','Mapa CI 220')`, instituicao)
	exec(`INSERT INTO public.instituicao VALUES($1::uuid,'ONG','Responsável CI')`, instituicao)
	for i, id := range []string{endereco, enderecoI} {
		exec(`INSERT INTO public.endereco(id,usuario_id,bairro,cidade,estado,latitude,longitude,principal,geocodificado_em)
   VALUES($1::uuid,$2::uuid,'Centro','Cidade CI 220','MG',$3,$4,true,now())`, id, []string{pessoa, instituicao}[i], []float64{-19.93287, -19.94}[i], []float64{-43.93567, -43.93}[i])
	}
	for i, id := range ids {
		exec(`INSERT INTO public.publicacao(id,usuario_id,endereco_id,titulo,descricao) VALUES($1::uuid,$2::uuid,$3::uuid,$4,'Descrição CI 220')`, id, pessoa, endereco, fmt.Sprintf("Mapa CI 220 %d", i))
	}
	exec(`INSERT INTO public.necessidade(publicacao_id) VALUES($1::uuid)`, ids[0])
	exec(`INSERT INTO public.oferta(publicacao_id) VALUES($1::uuid)`, ids[1])
	exec(`INSERT INTO public.campanha(publicacao_id,inicio,fim,forma_entrega) VALUES($1::uuid,(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date-1,(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date+1,'Retirada')`, ids[2])
	gin.SetMode(gin.TestMode)
	routerPara := func(id string) *gin.Engine {
		r := gin.New()
		v := &fakeVerifier{identity: auth.Identity{UserID: id}}
		RegisterLocalizacaoRoutes(r, v, pool)
		RegisterOportunidadesRoutes(r, v, oportunidades.NovoRepositorio(pool))
		return r
	}
	r := routerPara(pessoa)
	request := func(router *gin.Engine, method, path, body string, status int) string {
		t.Helper()
		req := httptest.NewRequest(method, path, strings.NewReader(body))
		req.Header.Set("Authorization", "Bearer valido")
		req.Header.Set("Content-Type", "application/json")
		res := httptest.NewRecorder()
		router.ServeHTTP(res, req)
		if res.Code != status {
			t.Fatalf("%s %s: %d: %s", method, path, res.Code, res.Body.String())
		}
		return res.Body.String()
	}
	get := func(path string, status int) string { return request(r, "GET", path, "", status) }
	put := func(usar, mapa bool) {
		request(r, "PATCH", "/usuarios/me/localizacao", fmt.Sprintf(`{"usar_localizacao":%t,"aparecer_mapa":%t}`, usar, mapa), 200)
	}
	if s := get("/usuarios/me/localizacao", 200); !strings.Contains(s, `"usar_localizacao":false`) || !strings.Contains(s, `"aparecer_mapa":false`) {
		t.Fatal(s)
	}
	for _, body := range []string{`{}`, `{"usar_localizacao":null,"aparecer_mapa":true}`, `{"usar_localizacao":true,"aparecer_mapa":true,"usuario_id":"outro"}`, `{"usar_localizacao":true,"aparecer_mapa":true} {}`} {
		request(r, "PATCH", "/usuarios/me/localizacao", body, 422)
	}
	for _, body := range []string{`{}`, `{"usar_localizacao":null}`, `{"aparecer_mapa":null,"usar_localizacao":true}`, `{"aparecer_mapa":"false"}`} {
		request(r, "PATCH", "/usuarios/me/localizacao", body, 422)
	}
	t.Run("duas sessões alteram preferências independentes sem reativar revogações", func(t *testing.T) {
		outraSessao := routerPara(pessoa)
		put(true, true)
		request(r, "PATCH", "/usuarios/me/localizacao", `{"aparecer_mapa":false}`, 200)
		s := request(outraSessao, "PATCH", "/usuarios/me/localizacao", `{"usar_localizacao":true}`, 200)
		if !strings.Contains(s, `"aparecer_mapa":false`) {
			t.Fatal("reativou mapa revogado", s)
		}
		request(r, "PATCH", "/usuarios/me/localizacao", `{"usar_localizacao":false}`, 200)
		s = request(outraSessao, "PATCH", "/usuarios/me/localizacao", `{"aparecer_mapa":true}`, 200)
		if !strings.Contains(s, `"usar_localizacao":false`) {
			t.Fatal("reativou uso revogado", s)
		}
		// Reconciliação offline envia somente o veto, sem restaurar a outra preferência.
		request(r, "PATCH", "/usuarios/me/localizacao", `{"aparecer_mapa":false}`, 200)
		s = request(outraSessao, "PATCH", "/usuarios/me/localizacao", `{"usar_localizacao":false}`, 200)
		if !strings.Contains(s, `"aparecer_mapa":false`) {
			t.Fatal("reconciliação reativou mapa", s)
		}
		put(false, false)
	})

	get("/usuarios/me/localizacao?usuario_id=outro", 422)
	get("/oportunidades?mapa=true&busca=Mapa%20CI%20220", 200)
	var pagina oportunidades.Pagina
	decode := func(path string) oportunidades.Pagina {
		t.Helper()
		var p oportunidades.Pagina
		if err := json.Unmarshal([]byte(get(path, 200)), &p); err != nil {
			t.Fatal(err)
		}
		return p
	}
	const mapa = "/oportunidades?mapa=true&busca=Mapa%20CI%20220"
	if p := decode(mapa); len(p.Dados) != 0 {
		t.Fatalf("visibilidade inicialmente desligada: %+v", p)
	}
	const geo = mapa + "&latitude=-19.93&longitude=-43.93&ordem=proximidade"
	get(geo, 403)
	put(false, true)
	pagina = decode(mapa)
	if len(pagina.Dados) != 3 {
		t.Fatalf("esperados 3 tipos: %+v", pagina)
	}
	for _, o := range pagina.Dados {
		if o.Latitude == nil || o.Longitude == nil || *o.Latitude == -19.93287 || *o.Longitude == -43.93567 || o.DistanciaMetros != nil {
			t.Fatalf("privacidade: %+v", o)
		}
		detail := get("/oportunidades/"+o.Tipo+"/"+o.ID, 200)
		if strings.Contains(detail, "19.93287") || strings.Contains(detail, "43.93567") {
			t.Fatal("coordenada privada no detalhe")
		}
	}
	put(true, true)
	request(routerPara(instituicao), "PATCH", "/usuarios/me/localizacao", `{"usar_localizacao":false,"aparecer_mapa":true}`, 200)
	pagina = decode(geo)
	if len(pagina.Dados) != 4 {
		t.Fatalf("quatro tipos geográficos: %+v", pagina)
	}
	for i, o := range pagina.Dados {
		if o.DistanciaMetros == nil || *o.DistanciaMetros < 0 {
			t.Fatal(o)
		}
		if i > 0 && *o.DistanciaMetros < *pagina.Dados[i-1].DistanciaMetros {
			t.Fatal("ordenação incorreta")
		}
		if o.Tipo == "instituicao" && (*o.Latitude != -19.94 || *o.Longitude != -43.93) {
			t.Fatal("instituição autorizada deve usar ponto exato")
		}
	}
	if p := decode(geo + "&distancia_maxima=1"); len(p.Dados) != 3 {
		t.Fatalf("raio em metros: %+v", p)
	}
	page1 := decode(geo + "&limite=2")
	page2 := decode(geo + "&limite=2&pagina=2")
	if page1.ProximaPagina == nil || len(page2.Dados) != 2 {
		t.Fatal("paginação")
	}
	for _, a := range page1.Dados {
		for _, b := range page2.Dados {
			if a.ID == b.ID && a.Tipo == b.Tipo {
				t.Fatal("paginação duplicada")
			}
		}
	}
	put(true, false)
	if p := decode(mapa); len(p.Dados) != 1 || p.Dados[0].Tipo != "instituicao" {
		t.Fatal("revogação não removeu pontos")
	}
	if p := decode("/oportunidades?busca=Mapa%20CI%20220"); len(p.Dados) != 4 {
		t.Fatal("revogação removeu busca manual")
	}
	exec(`UPDATE public.campanha SET fim=(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date-1,inicio=(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date-2 WHERE publicacao_id=$1::uuid`, ids[2])
	put(true, true)
	if p := decode(mapa); len(p.Dados) != 3 {
		t.Fatal("campanha expirada no mapa")
	}
	// Mudança no endereço invalida ponto e enfileira nova geocodificação.
	exec(`UPDATE public.endereco SET bairro='Novo Bairro' WHERE id=$1::uuid`, endereco)
	if p := decode(mapa); len(p.Dados) != 1 {
		t.Fatal("ponto antigo após alteração")
	}
	exec(`UPDATE public.endereco SET geocodificar_apos=now()-interval '1 day' WHERE id=$1::uuid`, endereco)
	gateway := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
		var e geocodificacao.Endereco
		if json.NewDecoder(req.Body).Decode(&e) != nil || e.Bairro != "Novo Bairro" || e.Pais != "BR" {
			t.Error("endereço do gateway inválido")
		}
		w.Header().Set("Content-Type", "application/json")
		fmt.Fprint(w, `{"latitude":-19.94,"longitude":-43.94}`)
	}))
	defer gateway.Close()
	if err := geocodificacao.Processar(ctx, pool, &geocodificacao.Cliente{URL: gateway.URL, HTTP: gateway.Client()}); err != nil {
		t.Fatal(err)
	}
	if p := decode(mapa); len(p.Dados) != 3 {
		t.Fatalf("geocodificação não publicou ponto: %+v", p)
	}
	exec(`UPDATE public.endereco SET bairro='Falha Gateway' WHERE id=$1::uuid`, endereco)
	exec(`UPDATE public.endereco SET geocodificar_apos=now()-interval '1 day' WHERE id=$1::uuid`, endereco)
	falha := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(503) }))
	defer falha.Close()
	if err := geocodificacao.Processar(ctx, pool, &geocodificacao.Cliente{URL: falha.URL, HTTP: falha.Client()}); err != nil {
		t.Fatal(err)
	}
	var adiado bool
	if err := pool.QueryRow(ctx, `SELECT latitude IS NULL AND geocodificado_em IS NULL AND geocodificar_apos>now()+interval '5 hours' FROM public.endereco WHERE id=$1::uuid`, endereco).Scan(&adiado); err != nil || !adiado {
		t.Fatalf("falha do gateway não adiou: %v", err)
	}
	var acesso bool
	if err := pool.QueryRow(ctx, `SELECT has_table_privilege('authenticated','public.preferencia_localizacao','SELECT') OR has_table_privilege('anon','public.preferencia_localizacao','UPDATE')`).Scan(&acesso); err != nil || acesso {
		t.Fatalf("preferências acessíveis pelo Data API: %v", err)
	}
	// Conta inativa não pode ler ou salvar preferências nem consultar proximidade.
	exec(`UPDATE public.usuario SET status='EXCLUIDA' WHERE id=$1::uuid`, pessoa)
	get("/usuarios/me/localizacao", 403)
	get(geo, 403)
}
