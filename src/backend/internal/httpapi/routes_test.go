package httpapi

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestHealthIsPublic(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := NewRouter()
	response := httptest.NewRecorder()
	router.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/health", nil))

	if response.Code != http.StatusOK || response.Body.String() != `{"status":"ok"}` {
		t.Fatalf("GET /health = %d %s", response.Code, response.Body.String())
	}
}

func TestProtectedRoutesApplyMiddleware(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := NewRouter()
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
