package httpapi

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/usuarios"
	"github.com/gin-gonic/gin"
)

type documentoFake struct {
	ocupado  bool
	err      error
	chamadas int
}

func (f *documentoFake) DocumentoEmUso(ctx context.Context, _, _ string) (bool, error) {
	f.chamadas++
	if _, ok := ctx.Deadline(); !ok {
		panic("consulta sem timeout")
	}
	return f.ocupado, f.err
}

func TestRotaDocumentoCadastro(t *testing.T) {
	for _, caso := range []struct {
		nome, corpo      string
		ocupado          bool
		err              error
		status, chamadas int
	}{
		{"CPF livre", `{"tipo":"CPF","documento":"52998224725"}`, false, nil, 204, 1},
		{"CNPJ ocupado", `{"tipo":"CNPJ","documento":"12ABC34501DE35"}`, true, nil, 409, 1},
		{"inválido", `{"tipo":"CPF","documento":"123"}`, false, usuarios.ErrCadastroInvalido, 422, 1},
		{"timeout", `{"tipo":"CPF","documento":"52998224725"}`, false, context.DeadlineExceeded, 503, 1},
		{"JSON inválido", `{`, false, nil, 400, 0},
		{"campo extra", `{"tipo":"CPF","documento":"52998224725","email":"x@example.test"}`, false, nil, 400, 0},
		{"corpos extras", `{} {}`, false, nil, 400, 0},
		{"corpo grande", `{"documento":"` + strings.Repeat("1", 1100) + `"}`, false, nil, 400, 0},
	} {
		t.Run(caso.nome, func(t *testing.T) {
			consulta := &documentoFake{ocupado: caso.ocupado, err: caso.err}
			router := gin.New()
			RegisterDocumentoCadastroRoute(router, consulta)
			resposta := httptest.NewRecorder()
			router.ServeHTTP(resposta, httptest.NewRequest(http.MethodPost, "/cadastro/validar-documento", strings.NewReader(caso.corpo)))
			if resposta.Code != caso.status || consulta.chamadas != caso.chamadas {
				t.Fatalf("status=%d chamadas=%d", resposta.Code, consulta.chamadas)
			}
			if resposta.Header().Get("Cache-Control") != "no-store" {
				t.Fatal("resposta pode ser armazenada em cache")
			}
			if resposta.Code == 204 && resposta.Body.Len() != 0 {
				t.Fatal("sucesso expôs dados")
			}
			if strings.Contains(resposta.Body.String(), "52998224725") {
				t.Fatal("resposta expôs documento")
			}
		})
	}
}

func TestRotaDocumentoLimitaTentativasSemConfiarEmHeader(t *testing.T) {
	consulta := &documentoFake{}
	router := gin.New()
	RegisterDocumentoCadastroRoute(router, consulta)
	for i := 0; i < 11; i++ {
		resposta := httptest.NewRecorder()
		req := httptest.NewRequest(http.MethodPost, "/cadastro/validar-documento", strings.NewReader(`{"tipo":"CPF","documento":"52998224725"}`))
		req.Header.Set("X-Forwarded-For", strings.Repeat("1", i+1))
		router.ServeHTTP(resposta, req)
		if i < 10 && resposta.Code != 204 {
			t.Fatal("limite antecipado")
		}
		if i == 10 && (resposta.Code != 429 || resposta.Header().Get("Retry-After") == "") {
			t.Fatal("limite não aplicado")
		}
	}
	if consulta.chamadas != 10 {
		t.Fatal("consulta executada após o limite")
	}
}

func TestLimiteDocumentoExpiraESeparaIPs(t *testing.T) {
	limite := &tentativasDocumento{ips: make(map[string]janelaDocumento)}
	agora := time.Now()
	for i := 0; i < 10; i++ {
		limite.permitir("ip1", agora)
	}
	if ok, _ := limite.permitir("ip1", agora); ok {
		t.Fatal("IP deveria estar bloqueado")
	}
	if ok, _ := limite.permitir("ip2", agora); !ok {
		t.Fatal("outro IP foi bloqueado")
	}
	if ok, _ := limite.permitir("ip1", agora.Add(5*time.Minute)); !ok {
		t.Fatal("limite não expirou")
	}
}

func TestLimiteDocumentoConcorrente(t *testing.T) {
	limite := &tentativasDocumento{ips: make(map[string]janelaDocumento)}
	agora := time.Now()
	var tarefas sync.WaitGroup
	resultados := make(chan bool, 50)
	for i := 0; i < 50; i++ {
		tarefas.Add(1)
		go func() {
			defer tarefas.Done()
			ok, _ := limite.permitir("mesmo-ip", agora)
			resultados <- ok
		}()
	}
	tarefas.Wait()
	close(resultados)
	permitidos := 0
	for ok := range resultados {
		if ok {
			permitidos++
		}
	}
	if permitidos != 10 {
		t.Fatalf("permitidos=%d; esperado 10", permitidos)
	}
}
