package httpapi

import (
	"context"
	"errors"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/feedback"
	"github.com/gin-gonic/gin"
)

type feedbackFake struct {
	usuario  string
	chamadas int
	err      error
}

func (f *feedbackFake) Avaliar(_ context.Context, u string, _ feedback.Avaliacao) (feedback.Resultado, error) {
	f.usuario = u
	f.chamadas++
	return feedback.Resultado{ID: "registro"}, f.err
}
func (f *feedbackFake) Denunciar(_ context.Context, u string, _ feedback.Denuncia) (feedback.Resultado, error) {
	f.usuario = u
	f.chamadas++
	return feedback.Resultado{ID: "registro"}, f.err
}
func (f *feedbackFake) Contexto(_ context.Context, u string, _ feedback.Avaliacao) (feedback.Contexto, error) {
	f.usuario = u
	f.chamadas++
	return feedback.Contexto{PodeAvaliar: true}, f.err
}
func TestFeedbackAutorizacaoJSONeErros(t *testing.T) {
	gin.SetMode(gin.TestMode)
	f := &feedbackFake{}
	router := gin.New()
	RegisterFeedbackRoutes(router, &fakeVerifier{identity: auth.Identity{UserID: "550e8400-e29b-41d4-a716-446655440001"}}, f)
	request := func(method, path, body string, autenticado bool) *httptest.ResponseRecorder {
		req := httptest.NewRequest(method, path, strings.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		if autenticado {
			req.Header.Set("Authorization", "Bearer token")
		}
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)
		return w
	}
	for _, rota := range [][2]string{{"POST", "/avaliacoes"}, {"POST", "/denuncias"}, {"GET", "/doacoes/id/avaliacao"}, {"GET", "/instituicoes/id/avaliacao"}} {
		if w := request(rota[0], rota[1], "{}", false); w.Code != 401 {
			t.Fatal(w.Code)
		}
	}
	if f.chamadas != 0 {
		t.Fatal("acessou sem sessão")
	}
	for _, b := range []string{`{"avaliador_id":"terceiro"}`, `{"usuario_id":"terceiro"}`, `null`, `{} {}`} {
		for _, path := range []string{"/avaliacoes", "/denuncias"} {
			if w := request("POST", path, b, true); w.Code != 422 {
				t.Fatal(b, w.Code, w.Body.String())
			}
		}
	}
	if f.chamadas != 0 {
		t.Fatal("passou JSON inválido")
	}
	if w := request("POST", "/avaliacoes", `{"nota":5,"instituicao_id":"id"}`, true); w.Code != 200 || f.usuario != "550e8400-e29b-41d4-a716-446655440001" {
		t.Fatal(w.Code, f.usuario)
	}
	for _, caso := range []struct {
		err    error
		status int
	}{{feedback.ErrProibido, 403}, {feedback.ErrNaoEncontrado, 404}, {feedback.ErrConflito, 409}, {feedback.ErrInvalido, 422}, {errors.New("segredo banco"), 500}} {
		f.err = caso.err
		w := request("POST", "/denuncias", `{"publicacao_id":"id","motivo":"Outro"}`, true)
		if w.Code != caso.status || strings.Contains(w.Body.String(), "segredo") {
			t.Fatal(w.Code, w.Body.String())
		}
	}
}
