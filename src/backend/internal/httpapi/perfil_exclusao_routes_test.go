package httpapi

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
)

func TestServidorRegistraExclusaoSemAfetarPerfil(t *testing.T) {
	gin.SetMode(gin.TestMode)

	router := NewRouter(
		pingerPerfilFake{},
		pingerPerfilFake{},
	)

	// Mantem GET e PATCH existentes.
	RegisterPerfilRoutes(
		router,
		verificadorPerfilFake{},
		servicoPerfilRotasFake{},
	)

	// Registra DELETE com servico simulado.
	excluidor := &excluidorContaHTTPFake{}

	RegisterExclusaoRoutes(
		router,
		verificadorPerfilFake{},
		excluidor,
	)

	casos := []struct {
		nome     string
		metodo   string
		caminho  string
		comToken bool
		esperado int
	}{
		{
			nome:     "health publica",
			metodo:   http.MethodGet,
			caminho:  "/health",
			esperado: http.StatusOK,
		},
		{
			nome:     "GET preservado",
			metodo:   http.MethodGet,
			caminho:  "/usuarios/me",
			comToken: true,
			esperado: http.StatusOK,
		},
		{
			nome:     "PATCH preservado",
			metodo:   http.MethodPatch,
			caminho:  "/usuarios/me",
			comToken: true,
			esperado: http.StatusOK,
		},
		{
			nome:     "DELETE autenticado",
			metodo:   http.MethodDelete,
			caminho:  "/usuarios/me",
			comToken: true,
			esperado: http.StatusNoContent,
		},
		{
			nome:     "DELETE sem token",
			metodo:   http.MethodDelete,
			caminho:  "/usuarios/me",
			esperado: http.StatusUnauthorized,
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			var corpo *strings.Reader

			if caso.metodo == http.MethodPatch {
				corpo = strings.NewReader(
					`{"nome_completo":"Ana Maria Costa"}`,
				)
			} else {
				corpo = strings.NewReader("")
			}

			req := httptest.NewRequest(
				caso.metodo,
				caso.caminho,
				corpo,
			)

			if caso.metodo == http.MethodPatch {
				req.Header.Set(
					"Content-Type",
					"application/json",
				)
			}

			if caso.comToken {
				req.Header.Set(
					"Authorization",
					"Bearer "+tokenSenhaRecenteTeste(30*time.Second),
				)
			}

			resp := httptest.NewRecorder()
			router.ServeHTTP(resp, req)

			if resp.Code != caso.esperado {
				t.Fatalf(
					"esperado %d; recebido %d: %s",
					caso.esperado,
					resp.Code,
					resp.Body.String(),
				)
			}
		})
	}

	if excluidor.chamadas != 1 {
		t.Fatalf(
			"exclusao deveria executar uma vez; executou %d",
			excluidor.chamadas,
		)
	}

	if excluidor.usuarioID != usuarioTeste {
		t.Fatal("DELETE nao utilizou o UUID autenticado")
	}
}

func TestRotaExclusaoAusenteQuandoDesativada(t *testing.T) {
	gin.SetMode(gin.TestMode)

	router := NewRouter(
		pingerPerfilFake{},
		pingerPerfilFake{},
	)

	// Reproduz o roteador do main.go quando
	// ACCOUNT_DELETION_ENABLED=false.
	// GET e PATCH sao registrados normalmente.
	RegisterPerfilRoutes(
		router,
		verificadorPerfilFake{},
		servicoPerfilRotasFake{},
	)

	// Nao registra RegisterExclusaoRoutes.

	// Confirma que DELETE nao existe entre as rotas.
	for _, rota := range router.Routes() {
		if rota.Method == http.MethodDelete &&
			rota.Path == "/usuarios/me" {
			t.Fatal("DELETE nao deveria estar registrado")
		}
	}

	// Mesmo autenticado, o usuario nao pode
	// acessar uma rota que esta desativada.
	req := httptest.NewRequest(
		http.MethodDelete,
		"/usuarios/me",
		nil,
	)
	req.Header.Set("Authorization", "Bearer token-teste")

	resp := httptest.NewRecorder()
	router.ServeHTTP(resp, req)

	if resp.Code != http.StatusNotFound {
		t.Fatalf(
			"esperado 404; recebido %d: %s",
			resp.Code,
			resp.Body.String(),
		)
	}

	// A consulta de perfil da #83 deve continuar
	// funcionando normalmente.
	reqGET := httptest.NewRequest(
		http.MethodGet,
		"/usuarios/me",
		nil,
	)
	reqGET.Header.Set(
		"Authorization",
		"Bearer token-teste",
	)

	respGET := httptest.NewRecorder()
	router.ServeHTTP(respGET, reqGET)

	if respGET.Code != http.StatusOK {
		t.Fatalf(
			"GET deveria continuar funcionando; recebido %d",
			respGET.Code,
		)
	}
}
