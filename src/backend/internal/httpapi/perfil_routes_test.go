package httpapi

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
	"github.com/gin-gonic/gin"
)

// Serviço simulado para testar as rotas registradas.
type servicoPerfilRotasFake struct{}

func (servicoPerfilRotasFake) ConsultarPerfil(
	_ context.Context,
	usuarioID string,
) (perfil.Perfil, error) {
	return perfil.Perfil{
		ID:        usuarioID,
		Email:     "ana@example.org",
		Status:    perfil.StatusAtiva,
		TipoConta: perfil.ContaCPF,
	}, nil
}

func (servicoPerfilRotasFake) AtualizarPerfil(
	_ context.Context,
	usuarioID string,
	_ []byte,
) (perfil.Perfil, error) {
	return perfil.Perfil{
		ID:        usuarioID,
		Email:     "ana@example.org",
		Status:    perfil.StatusAtiva,
		TipoConta: perfil.ContaCPF,
	}, nil
}

func TestServidorRegistraRotasDePerfil(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// Utiliza os pingers e o verificador falsos
	// já existentes em perfil_test.go.
	router := NewRouter(
		pingerPerfilFake{},
		pingerPerfilFake{},
	)

	RegisterPerfilRoutes(
		router,
		verificadorPerfilFake{},
		servicoPerfilRotasFake{},
	)

	// Reproduz a criação do servidor no main.go.
	server := NewServerWithHandler("8080", router)

	casos := []struct {
		nome     string
		metodo   string
		caminho  string
		corpo    string
		comToken bool
		esperado int
	}{
		{
			nome:     "health público",
			metodo:   http.MethodGet,
			caminho:  "/health",
			esperado: http.StatusOK,
		},
		{
			nome:     "GET autenticado",
			metodo:   http.MethodGet,
			caminho:  "/usuarios/me",
			comToken: true,
			esperado: http.StatusOK,
		},
		{
			nome:     "GET sem token",
			metodo:   http.MethodGet,
			caminho:  "/usuarios/me",
			esperado: http.StatusUnauthorized,
		},
		{
			nome:     "PATCH autenticado",
			metodo:   http.MethodPatch,
			caminho:  "/usuarios/me",
			corpo:    `{"nome_completo":"Ana Maria Costa"}`,
			comToken: true,
			esperado: http.StatusOK,
		},
		{
			nome:     "PATCH sem token",
			metodo:   http.MethodPatch,
			caminho:  "/usuarios/me",
			corpo:    `{"nome_completo":"Ana Maria Costa"}`,
			esperado: http.StatusUnauthorized,
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			req := httptest.NewRequest(
				caso.metodo,
				caso.caminho,
				strings.NewReader(caso.corpo),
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
					"Bearer token-teste",
				)
			}

			resp := httptest.NewRecorder()
			server.Handler.ServeHTTP(resp, req)

			if resp.Code != caso.esperado {
				t.Fatalf(
					"esperado %d, recebido %d: %s",
					caso.esperado,
					resp.Code,
					resp.Body.String(),
				)
			}

			// Para consultas autenticadas,
			// verifica se o perfil pertence ao token.
			if caso.comToken &&
				caso.esperado == http.StatusOK &&
				!strings.Contains(
					resp.Body.String(),
					usuarioTeste,
				) {
				t.Fatal("UUID autenticado não retornado")
			}
		})
	}
}
