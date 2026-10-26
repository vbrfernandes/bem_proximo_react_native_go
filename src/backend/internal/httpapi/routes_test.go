package httpapi

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

type testPinger struct {
	err error
}

func (p testPinger) Ping(context.Context) error {
	return p.err
}

func TestHealthIsPublic(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := NewRouter(testPinger{})
	response := httptest.NewRecorder()
	router.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/health", nil))

	if response.Code != http.StatusOK || response.Body.String() != `{"status":"ok"}` {
		t.Fatalf("GET /health = %d %s", response.Code, response.Body.String())
	}
}

func TestHealthReturns503WhenDatabaseIsUnavailable(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := NewRouter(testPinger{err: errors.New("database offline")})
	response := httptest.NewRecorder()
	router.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/health", nil))

	const want = `{"error":{"code":"SERVICE_UNAVAILABLE","message":"Serviço indisponível."}}`
	if response.Code != http.StatusServiceUnavailable || response.Body.String() != want {
		t.Fatalf("GET /health = %d %s; esperado 503 %s", response.Code, response.Body.String(), want)
	}
}

func TestProtectedRoutesApplyMiddleware(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := NewRouter(testPinger{})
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
