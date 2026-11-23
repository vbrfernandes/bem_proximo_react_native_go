package httpapi

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"regexp"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/usuarios"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Opt-in: executar apenas com scripts/test-cadastro-integracao.py.
// Auth, PostgreSQL e SMTP reais, todos descartáveis e sem credenciais do projeto.
const segredoAuthLocal = "chave-somente-testes-locais-descartaveis-249"

type transporteAuthLocal struct{}

func (transporteAuthLocal) RoundTrip(req *http.Request) (*http.Response, error) {
	copia := req.Clone(req.Context())
	u := *req.URL
	u.Scheme, u.Host = "http", "127.0.0.1:9998"
	u.Path = strings.TrimPrefix(u.Path, "/auth/v1")
	copia.URL = &u
	return http.DefaultTransport.RoundTrip(copia)
}

func TestIntegracaoCadastroAuth(t *testing.T) {
	if os.Getenv("BEMPROXIMO_CADASTRO_INTEGRACAO") != "sim" {
		t.Skip("requer ambiente descartável do runner de integração")
	}
	ctx, cancelar := context.WithTimeout(context.Background(), 90*time.Second)
	defer cancelar()
	pool, err := pgxpool.New(ctx, "postgres://postgres:postgres@127.0.0.1:5549/bemproximo_ci?sslmode=disable")
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	templateListener, err := net.Listen("tcp", ":9094")
	if err != nil {
		t.Fatal(err)
	}
	template := &http.Server{Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_, _ = io.WriteString(w, "<html><body>Codigo: {{ .Token }}</body></html>")
	}), ReadHeaderTimeout: 3 * time.Second}
	go template.Serve(templateListener)
	defer template.Close()

	clienteAuth := &http.Client{Transport: transporteAuthLocal{}, Timeout: 5 * time.Second}
	verificador, err := auth.NewSupabaseVerifier("https://auth-local.test", "chave-publica-local", clienteAuth)
	if err != nil {
		t.Fatal(err)
	}
	cabecalho := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"HS256","typ":"JWT"}`))
	claims, _ := json.Marshal(map[string]any{"role": "service_role", "aud": "authenticated", "exp": time.Now().Add(time.Hour).Unix()})
	jwt := cabecalho + "." + base64.RawURLEncoding.EncodeToString(claims)
	mac := hmac.New(sha256.New, []byte(segredoAuthLocal))
	mac.Write([]byte(jwt))
	jwt += "." + base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
	admin, err := auth.NewSupabaseAdmin("https://auth-local.test", jwt, clienteAuth)
	if err != nil {
		t.Fatal(err)
	}
	repo := usuarios.NovoRepositorioPostgres(pool)
	perfis := perfil.NovoServico(perfil.NewRepositorioPostgres(pool))
	router := gin.New()
	RegisterDocumentoCadastroRoute(router, usuarios.NovaConsultaDocumentoPostgres(pool))
	RegisterCadastroPerfilRoute(router, verificador, repo, perfis)
	RegisterPerfilRoutes(router, verificador, perfis)
	RegisterDescartarIdentidadePendenteRoute(router, verificador, perfis, repo, admin)
	api := httptest.NewServer(router)
	defer api.Close()

	clienteHTTP := &http.Client{Timeout: 10 * time.Second}
	request := func(t *testing.T, method, destino, token string, corpo any) (int, map[string]any) {
		t.Helper()
		var body io.Reader
		if corpo != nil {
			raw, _ := json.Marshal(corpo)
			body = bytes.NewReader(raw)
		}
		req, e := http.NewRequest(method, destino, body)
		if e != nil {
			t.Fatal(e)
		}
		req.Header.Set("Content-Type", "application/json")
		if token != "" {
			req.Header.Set("Authorization", "Bearer "+token)
		}
		res, e := clienteHTTP.Do(req)
		if e != nil {
			t.Fatal(e)
		}
		defer res.Body.Close()
		data := map[string]any{}
		if res.StatusCode != 204 {
			_ = json.NewDecoder(res.Body).Decode(&data)
		}
		return res.StatusCode, data
	}
	contar := func(t *testing.T, email string) int {
		t.Helper()
		var n int
		if err := pool.QueryRow(ctx, "SELECT count(*) FROM auth.users WHERE email=$1", email).Scan(&n); err != nil {
			t.Fatal(err)
		}
		return n
	}
	mensagens := func(t *testing.T, email string) []string {
		t.Helper()
		res, e := clienteHTTP.Get("http://127.0.0.1:8026/api/v1/messages")
		if e != nil {
			t.Fatal(e)
		}
		defer res.Body.Close()
		var caixa struct {
			Messages []struct {
				ID string
				To []struct{ Address string }
			}
		}
		if e = json.NewDecoder(res.Body).Decode(&caixa); e != nil {
			t.Fatal(e)
		}
		ids := []string{}
		for _, m := range caixa.Messages {
			for _, to := range m.To {
				if to.Address == email {
					ids = append(ids, m.ID)
				}
			}
		}
		return ids
	}
	codigo := func(t *testing.T, email string, quantidade int) string {
		t.Helper()
		for i := 0; i < 40; i++ {
			ids := mensagens(t, email)
			if len(ids) >= quantidade {
				res, e := clienteHTTP.Get("http://127.0.0.1:8026/api/v1/message/" + ids[0])
				if e != nil {
					t.Fatal(e)
				}
				var msg struct{ Text, HTML string }
				e = json.NewDecoder(res.Body).Decode(&msg)
				res.Body.Close()
				if e != nil {
					t.Fatal(e)
				}
				otp := regexp.MustCompile(`\b[0-9]{6}\b`).FindString(msg.Text + " " + msg.HTML)
				if otp != "" {
					return otp
				}
			}
			time.Sleep(100 * time.Millisecond)
		}
		t.Fatal("e-mail com código não chegou ao SMTP descartável")
		return ""
	}
	criar := func(t *testing.T, email string) string {
		t.Helper()
		status, data := request(t, "POST", "http://127.0.0.1:9998/signup", "", map[string]string{"email": email, "password": "Teste249Cadastro!"})
		if status != 200 {
			t.Fatalf("signup HTTP %d: %v", status, data)
		}
		if data["access_token"] != nil {
			t.Fatal("cadastro dispensou confirmação de e-mail")
		}
		id, _ := data["id"].(string)
		if id == "" {
			t.Fatal("signup sem identidade")
		}
		return id
	}
	confirmar := func(t *testing.T, email string, quantidade int) string {
		t.Helper()
		otp := codigo(t, email, quantidade)
		status, data := request(t, "POST", "http://127.0.0.1:9998/verify", "", map[string]string{"email": email, "token": otp, "type": "email"})
		if status != 200 {
			t.Fatalf("confirmação HTTP %d", status)
		}
		token, _ := data["access_token"].(string)
		if token == "" {
			t.Fatal("confirmação sem sessão")
		}
		return token
	}
	corpo := func(tipo, documento string) map[string]any {
		c := map[string]any{"tipo_conta": tipo, "endereco": map[string]string{"cep": "30130009", "logradouro": "Rua Sintetica", "numero": "249", "bairro": "Centro", "cidade": "Belo Horizonte", "estado": "MG"}}
		if tipo == "CPF" {
			c["nome_completo"], c["cpf"] = "Pessoa Sintetica", documento
		} else {
			c["razao_social"], c["nome_fantasia"], c["cnpj"] = "Organizacao Sintetica", "Teste249", documento
		}
		return c
	}
	preliminar := func(t *testing.T, tipo, documento string) int {
		status, _ := request(t, "POST", api.URL+"/cadastro/validar-documento", "", map[string]string{"tipo": tipo, "documento": documento})
		return status
	}
	for _, caso := range []struct{ tipo, documento string }{{"CPF", "52998224725"}, {"CNPJ", "12ABC34501DE35"}} {
		t.Run(caso.tipo+" disponível, reenvio e retomada", func(t *testing.T) {
			email := "disponivel-" + strings.ToLower(caso.tipo) + "@example.test"
			if s := preliminar(t, caso.tipo, caso.documento); s != 204 {
				t.Fatalf("preliminar=%d", s)
			}
			id := criar(t, email)
			_ = codigo(t, email, 1)
			status, data := request(t, "POST", "http://127.0.0.1:9998/token?grant_type=password", "", map[string]string{"email": email, "password": "Teste249Cadastro!"})
			if status != 400 || data["error_code"] != "email_not_confirmed" {
				t.Fatalf("retomada pendente HTTP %d: %v", status, data)
			}
			if contar(t, email) != 1 || len(mensagens(t, email)) != 1 {
				t.Fatal("retomada criou conta ou enviou novo código")
			}
			time.Sleep(1100 * time.Millisecond)
			status, _ = request(t, "POST", "http://127.0.0.1:9998/resend", "", map[string]string{"email": email, "type": "signup"})
			if status != 200 {
				t.Fatalf("reenvio HTTP %d", status)
			}
			token := confirmar(t, email, 2)
			status, _ = request(t, "GET", api.URL+"/usuarios/me", token, nil)
			if status != 404 {
				t.Fatalf("identidade pendente GET=%d", status)
			}
			status, _ = request(t, "POST", api.URL+"/usuarios/perfil", token, corpo(caso.tipo, caso.documento))
			if status != 201 {
				t.Fatalf("perfil HTTP %d", status)
			}
			// Confirma resultado perdido por GET em vez de criar outra identidade.
			status, _ = request(t, "GET", api.URL+"/usuarios/me", token, nil)
			if status != 200 || contar(t, email) != 1 {
				t.Fatal("retomada de perfil não confirmou a única conta")
			}
			if s := preliminar(t, caso.tipo, caso.documento); s != 409 {
				t.Fatalf("documento persistido preliminar=%d", s)
			}
			var n int
			if err := pool.QueryRow(ctx, "SELECT count(*) FROM public.usuario WHERE id=$1::uuid", id).Scan(&n); err != nil || n != 1 {
				t.Fatalf("perfil n=%d err=%v", n, err)
			}
			if len(mensagens(t, email)) != 2 {
				t.Fatal("quantidade inesperada de e-mails")
			}
		})
	}
	for _, caso := range []struct{ tipo, documento string }{{"CPF", "12345678909"}, {"CNPJ", "11222333000181"}} {
		t.Run(caso.tipo+" concorrência e descarte real", func(t *testing.T) {
			tokens, emails := [2]string{}, [2]string{}
			for i := 0; i < 2; i++ {
				if s := preliminar(t, caso.tipo, caso.documento); s != 204 {
					t.Fatalf("preliminar concorrente=%d", s)
				}
				emails[i] = fmt.Sprintf("concorrente-%s-%d@example.test", strings.ToLower(caso.tipo), i)
				_ = criar(t, emails[i])
				tokens[i] = confirmar(t, emails[i], 1)
			}
			resultados := [2]int{}
			var wg sync.WaitGroup
			for i := 0; i < 2; i++ {
				wg.Add(1)
				go func(i int) {
					defer wg.Done()
					raw, err := json.Marshal(corpo(caso.tipo, caso.documento))
					if err != nil {
						return
					}
					req, err := http.NewRequest("POST", api.URL+"/usuarios/perfil", bytes.NewReader(raw))
					if err != nil {
						return
					}
					req.Header.Set("Content-Type", "application/json")
					req.Header.Set("Authorization", "Bearer "+tokens[i])
					res, err := clienteHTTP.Do(req)
					if err != nil {
						return
					}
					defer res.Body.Close()
					resultados[i] = res.StatusCode
				}(i)
			}
			wg.Wait()
			vencedor, perdedor := 0, 1
			if resultados[0] == 409 {
				vencedor, perdedor = 1, 0
			}
			if resultados[vencedor] != 201 || resultados[perdedor] != 409 {
				t.Fatalf("resultados=%v", resultados)
			}
			status, _ := request(t, "DELETE", api.URL+"/usuarios/me/identidade-pendente", tokens[perdedor], nil)
			if status != 204 {
				t.Fatalf("descarte real HTTP %d", status)
			}
			if contar(t, emails[perdedor]) != 0 || contar(t, emails[vencedor]) != 1 {
				t.Fatal("descarte deixou órfão ou apagou vencedor")
			}
			status, _ = request(t, "DELETE", api.URL+"/usuarios/me/identidade-pendente", tokens[vencedor], nil)
			if status != 409 || contar(t, emails[vencedor]) != 1 {
				t.Fatal("descarte não protegeu o perfil concluído")
			}
			var n int
			tabela, coluna := "usuario_cpf", "cpf"
			if caso.tipo == "CNPJ" {
				tabela, coluna = "usuario_cnpj", "cnpj"
			}
			err := pool.QueryRow(ctx, "SELECT count(*) FROM public."+tabela+" WHERE "+coluna+"=$1", caso.documento).Scan(&n)
			if err != nil || n != 1 {
				t.Fatalf("unicidade n=%d err=%v", n, err)
			}
		})
	}
	t.Run("indisponibilidade real do banco", func(t *testing.T) {
		fechado, err := pgxpool.New(ctx, "postgres://postgres:postgres@127.0.0.1:5549/bemproximo_ci?sslmode=disable")
		if err != nil {
			t.Fatal(err)
		}
		fechado.Close()
		r := gin.New()
		RegisterDocumentoCadastroRoute(r, usuarios.NovaConsultaDocumentoPostgres(fechado))
		server := httptest.NewServer(r)
		defer server.Close()
		status, _ := request(t, "POST", server.URL+"/cadastro/validar-documento", "", map[string]string{"tipo": "CPF", "documento": "52998224725"})
		if status != 503 {
			t.Fatalf("consulta indisponível HTTP %d", status)
		}
	})
	// A URI usada pelos clientes reais permanece HTTPS; apenas o transporte de teste
	// aponta ao Auth loopback. Nenhum certificado ou validação de produção é alterado.
}
