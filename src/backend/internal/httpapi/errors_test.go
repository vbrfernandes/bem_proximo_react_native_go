package httpapi

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestWriteErrorUsesAPIContract(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := NewRouter(testPinger{}, testPinger{})
	router.GET("/erro", func(c *gin.Context) {
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Dados inválidos.", map[string]string{"cpf": "CPF inválido."})
	})

	response := httptest.NewRecorder()
	router.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/erro", nil))
	if response.Code != http.StatusUnprocessableEntity {
		t.Fatalf("status = %d; esperado 422", response.Code)
	}
	var body struct {
		Error errorDetail `json:"error"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
		t.Fatalf("JSON inválido: %v", err)
	}
	if body.Error.Code != "VALIDATION_ERROR" || body.Error.Fields["cpf"] != "CPF inválido." {
		t.Fatalf("erro fora do contrato: %+v", body.Error)
	}
}

func TestRecoveryDoesNotExposePanic(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := NewRouter(testPinger{}, testPinger{})
	router.GET("/falha", func(c *gin.Context) {
		panic("segredo interno")
	})

	response := httptest.NewRecorder()
	router.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/falha", nil))
	if response.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d; esperado 500", response.Code)
	}
	if strings.Contains(response.Body.String(), "segredo interno") || !strings.Contains(response.Body.String(), `"code":"INTERNAL_ERROR"`) {
		t.Fatalf("resposta interna inadequada: %s", response.Body.String())
	}
}

func TestUnknownRouteUsesNotFoundError(t *testing.T) {
	gin.SetMode(gin.TestMode)
	response := httptest.NewRecorder()
	NewRouter(testPinger{}, testPinger{}).ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/rota-inexistente", nil))

	if response.Code != http.StatusNotFound || !strings.Contains(response.Body.String(), `"code":"NOT_FOUND"`) {
		t.Fatalf("erro 404 fora do contrato: %d %s", response.Code, response.Body.String())
	}
}
