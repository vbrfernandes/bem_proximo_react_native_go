package httpapi

import (
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/doacoes"
	"github.com/gin-gonic/gin"
	"net/http/httptest"
	"testing"
)

func TestDoacoesExigemAutenticacao(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	// Sem pool: qualquer acesso indevido ao repositório faria o teste falhar.
	RegisterDoacoesRoutes(router, &fakeVerifier{}, &doacoes.Repositorio{})
	for _, rota := range [][2]string{{"GET", "/doacoes"}, {"POST", "/doacoes"}, {"GET", "/doacoes/123"}, {"PUT", "/doacoes/123"}, {"GET", "/conversas/123/doacao-contexto"}} {
		w := httptest.NewRecorder()
		router.ServeHTTP(w, httptest.NewRequest(rota[0], rota[1], nil))
		if w.Code != 401 {
			t.Errorf("%s %s: %d", rota[0], rota[1], w.Code)
		}
	}
}
