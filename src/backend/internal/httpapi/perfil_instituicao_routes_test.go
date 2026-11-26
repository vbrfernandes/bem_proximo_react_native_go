package httpapi

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
	"strings"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/oportunidades"
	"github.com/gin-gonic/gin"
)

type consultorInstituicaoFake struct {
	resultado oportunidades.PerfilInstitucional
	err error
}
func (f consultorInstituicaoFake) ConsultarPerfilInstitucional(_ context.Context, _ string) (oportunidades.PerfilInstitucional, error) {
	return f.resultado, f.err
}

func TestPerfilInstitucionalHTTP(t *testing.T) {
	gin.SetMode(gin.TestMode)
	id := "550e8400-e29b-41d4-a716-446655440001"
	for _, tc := range []struct {nome, id string; token bool; erro error; status int}{
		{"sucesso", id, true, nil, 200},
		{"inexistente", id, true, oportunidades.ErrNaoEncontrada, 404},
		{"erro servidor", id, true, errors.New("falha de banco"), 500},
		{"uuid inválido", "abc", true, nil, 422},
		{"sem sessão", id, false, nil, 401},
	} {
		t.Run(tc.nome, func(t *testing.T){
			router := gin.New()
			RegisterPerfilInstitucionalRoute(router, &fakeVerifier{identity:auth.Identity{UserID:id}}, consultorInstituicaoFake{
				resultado: oportunidades.PerfilInstitucional{ID:id, Nome:"ONG de Teste", Publicacoes:[]oportunidades.PublicacaoInstitucional{}, Avaliacoes:[]oportunidades.AvaliacaoInstitucional{}},
				err:tc.erro,
			})
			req := httptest.NewRequest(http.MethodGet, "/instituicoes/"+tc.id, nil)
			if tc.token {req.Header.Set("Authorization", "Bearer token-valido")}
			res := httptest.NewRecorder()
			router.ServeHTTP(res, req)
			if res.Code != tc.status {t.Fatalf("status %d, esperado %d: %s",res.Code,tc.status,res.Body.String())}
			if tc.status==200 {
				corpo:=res.Body.String()
				if !containsTexto(corpo, "ONG de Teste") || containsTexto(corpo, "cpf") {
					t.Fatalf("resposta pública inesperada: %s", corpo)
				}
			}
		})
	}
}
func containsTexto(texto, fragmento string) bool { return strings.Contains(texto, fragmento) }
