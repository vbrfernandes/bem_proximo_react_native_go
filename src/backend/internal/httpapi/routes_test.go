package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgconn"
)

type testPinger struct {
	err error
}

func (p testPinger) Ping(context.Context) error {
	return p.err
}

func TestHealthIsPublic(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := NewRouter(testPinger{}, testPinger{})
	response := httptest.NewRecorder()
	router.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/health", nil))

	if response.Code != http.StatusOK {
		t.Fatalf("GET /health = %d %s", response.Code, response.Body.String())
	}
	var body healthResponse
	if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if body.Status != "ok" || body.Error != nil || body.Components["api"].Status != "running" ||
		body.Components["configuration"].Status != "loaded" ||
		body.Components["database_pool"].Status != "initialized" ||
		body.Components["supabase_auth"].Status != "connected" ||
		body.Components["postgresql"].Status != "connected" {
		t.Fatalf("diagnóstico de sucesso incorreto: %+v", body)
	}
}

func TestHealthReturns503WhenDatabaseIsUnavailable(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := NewRouter(testPinger{err: errors.New("database offline")}, testPinger{})
	response := httptest.NewRecorder()
	router.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/health", nil))

	if response.Code != http.StatusServiceUnavailable {
		t.Fatalf("GET /health = %d %s; esperado 503", response.Code, response.Body.String())
	}
	var body healthResponse
	if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if body.Status != "unavailable" || body.Error == nil || body.Error.Code != "SERVICE_UNAVAILABLE" ||
		body.Error.Message != "Não foi possível conectar ao PostgreSQL." ||
		body.Components["postgresql"].Status != "unavailable" || body.Components["postgresql"].Reason != "connection_failed" {
		t.Fatalf("diagnóstico de falha incorreto: %+v", body)
	}
	if body.Components["supabase_auth"].Status != "connected" {
		t.Fatalf("o health deve mostrar que o Supabase Auth respondeu: %+v", body)
	}
}

func TestHealthClassifiesDatabaseFailureWithoutExposingDetails(t *testing.T) {
	gin.SetMode(gin.TestMode)
	for _, test := range []struct {
		name    string
		err     error
		reason  string
		message string
	}{
		{name: "timeout", err: context.DeadlineExceeded, reason: "timeout", message: "Tempo esgotado ao conectar ao PostgreSQL."},
		{name: "senha", err: &pgconn.PgError{Code: "28P01", Message: "secret-example"}, reason: "authentication_failed", message: "Credenciais do PostgreSQL rejeitadas."},
		{name: "banco", err: &pgconn.PgError{Code: "3D000", Message: "secret-example"}, reason: "database_not_found", message: "Banco de dados PostgreSQL não encontrado."},
	} {
		t.Run(test.name, func(t *testing.T) {
			response := httptest.NewRecorder()
			NewRouter(testPinger{err: test.err}, testPinger{}).ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/health", nil))
			var body healthResponse
			if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
				t.Fatal(err)
			}
			if response.Code != http.StatusServiceUnavailable || body.Components["postgresql"].Reason != test.reason ||
				body.Error == nil || body.Error.Message != test.message {
				t.Fatalf("GET /health = %d %s", response.Code, response.Body.String())
			}
			if strings.Contains(response.Body.String(), "secret-example") {
				t.Fatal("resposta expôs detalhe interno do banco")
			}
		})
	}
}

func TestHealthReturns503WhenAuthIsUnavailable(t *testing.T) {
	gin.SetMode(gin.TestMode)
	for _, test := range []struct {
		name    string
		err     error
		reason  string
		message string
	}{
		{name: "chave inválida", err: auth.ErrInvalidAPIKey, reason: "invalid_api_key", message: "Chave publicável do Supabase Auth rejeitada."},
		{name: "serviço indisponível", err: auth.ErrAuthUnavailable, reason: "service_unavailable", message: "Supabase Auth indisponível."},
		{name: "resposta inesperada", err: auth.ErrUnexpectedAuthResponse, reason: "unexpected_response", message: "Supabase Auth retornou uma resposta inesperada."},
		{name: "timeout", err: context.DeadlineExceeded, reason: "timeout", message: "Tempo esgotado ao consultar o Supabase Auth."},
		{name: "conexão", err: errors.New("secret-example"), reason: "connection_failed", message: "Não foi possível consultar o Supabase Auth."},
	} {
		t.Run(test.name, func(t *testing.T) {
			response := httptest.NewRecorder()
			NewRouter(testPinger{}, testPinger{err: test.err}).ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/health", nil))
			var body healthResponse
			if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
				t.Fatal(err)
			}
			if response.Code != http.StatusServiceUnavailable || body.Status != "unavailable" ||
				body.Components["postgresql"].Status != "connected" ||
				body.Components["supabase_auth"].Status != "unavailable" ||
				body.Components["supabase_auth"].Reason != test.reason ||
				body.Error == nil || body.Error.Code != "SERVICE_UNAVAILABLE" || body.Error.Message != test.message {
				t.Fatalf("GET /health = %d %s", response.Code, response.Body.String())
			}
			if strings.Contains(response.Body.String(), "secret-example") {
				t.Fatal("resposta expôs detalhe interno do Auth")
			}
		})
	}
}

func TestHealthReportsBothFailures(t *testing.T) {
	gin.SetMode(gin.TestMode)
	response := httptest.NewRecorder()
	NewRouter(testPinger{err: errors.New("database offline")}, testPinger{err: auth.ErrAuthUnavailable}).ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/health", nil))
	var body healthResponse
	if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if response.Code != http.StatusServiceUnavailable || body.Status != "unavailable" ||
		body.Components["postgresql"].Status != "unavailable" ||
		body.Components["supabase_auth"].Status != "unavailable" ||
		body.Error == nil || body.Error.Message != "PostgreSQL e Supabase Auth indisponíveis." {
		t.Fatalf("GET /health = %d %s", response.Code, response.Body.String())
	}
}

func TestProtectedRoutesApplyMiddleware(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := NewRouter(testPinger{}, testPinger{})
	protected := ProtectedRoutes(router, func(c *gin.Context) {
		c.AbortWithStatus(http.StatusUnauthorized)
	})
	protected.GET("/teste", func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	response := httptest.NewRecorder()
	router.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/teste", nil))
	if response.Code != http.StatusUnauthorized {
		t.Fatalf("GET /teste = %d; esperado 401", response.Code)
	}
}
