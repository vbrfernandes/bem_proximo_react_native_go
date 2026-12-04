package httpapi

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/gin-gonic/gin"
)

type fakeVerifier struct {
	token    string
	identity auth.Identity
	err      error
}

func (v *fakeVerifier) Verify(_ context.Context, token string) (auth.Identity, error) {
	v.token = token
	return v.identity, v.err
}

func TestAuthenticateProtectsRouteAndSharesIdentity(t *testing.T) {
	gin.SetMode(gin.TestMode)
	verifier := &fakeVerifier{identity: auth.Identity{UserID: "user-id", Email: "pessoa@example.com"}}
	router := NewRouter(testPinger{}, testPinger{})
	ProtectedRoutes(router, Authenticate(verifier)).GET("/teste", func(c *gin.Context) {
		identity, ok := auth.IdentityFromContext(c.Request.Context())
		if !ok || identity.UserID != "user-id" || identity.Email != "pessoa@example.com" {
			t.Errorf("identidade não chegou à rota: %+v", identity)
		}
		c.Status(http.StatusNoContent)
	})

	request := httptest.NewRequest(http.MethodGet, "/teste", nil)
	request.Header.Set("Authorization", "Bearer access-token")
	response := httptest.NewRecorder()
	router.ServeHTTP(response, request)
	if response.Code != http.StatusNoContent || verifier.token != "access-token" {
		t.Fatalf("rota autenticada = %d, token = %q", response.Code, verifier.token)
	}

	health := httptest.NewRecorder()
	router.ServeHTTP(health, httptest.NewRequest(http.MethodGet, "/health", nil))
	if health.Code != http.StatusOK {
		t.Fatalf("health deveria continuar pública: %d", health.Code)
	}
}

func TestAuthenticateReturnsContractErrors(t *testing.T) {
	gin.SetMode(gin.TestMode)
	for _, test := range []struct {
		name   string
		header string
		err    error
		status int
		code   string
	}{
		{name: "sem token", status: http.StatusUnauthorized, code: "UNAUTHENTICATED"},
		{name: "header inválido", header: "Basic token", status: http.StatusUnauthorized, code: "UNAUTHENTICATED"},
		{name: "token expirado", header: "Bearer expired", err: auth.ErrInvalidToken, status: http.StatusUnauthorized, code: "UNAUTHENTICATED"},
		{name: "serviço indisponível", header: "Bearer token", err: auth.ErrAuthUnavailable, status: http.StatusServiceUnavailable, code: "SERVICE_UNAVAILABLE"},
		{name: "timeout do Auth", header: "Bearer token", err: context.DeadlineExceeded, status: http.StatusServiceUnavailable, code: "SERVICE_UNAVAILABLE"},
		{name: "resposta inesperada", header: "Bearer token", err: auth.ErrUnexpectedAuthResponse, status: http.StatusInternalServerError, code: "INTERNAL_ERROR"},
		{name: "erro interno inesperado", header: "Bearer token", err: errors.New("falha inesperada"), status: http.StatusInternalServerError, code: "INTERNAL_ERROR"},
	} {
		t.Run(test.name, func(t *testing.T) {
			verifier := &fakeVerifier{err: test.err}
			router := NewRouter(testPinger{}, testPinger{})

			rotaExecutada := false

			ProtectedRoutes(router, Authenticate(verifier)).GET("/teste", func(c *gin.Context) {
				rotaExecutada = true
				c.Status(http.StatusNoContent)
			})
			request := httptest.NewRequest(http.MethodGet, "/teste", nil)
			if test.header != "" {
				request.Header.Set("Authorization", test.header)
			}
			response := httptest.NewRecorder()
			router.ServeHTTP(response, request)

			if rotaExecutada {
				t.Fatal("rota protegida executada apesar da falha de autenticação")
			}

			if response.Code != test.status || !containsErrorCode(response.Body.String(), test.code) {
				t.Fatalf("resposta = %d %s", response.Code, response.Body.String())
			}
		})
	}
}

func containsErrorCode(body, code string) bool {
	return strings.Contains(body, `"code":"`+code+`"`)
}
