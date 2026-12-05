package httpapi

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
)

type servicoRecuperacaoFotosTeste struct{ servicoFotosTeste }

func (s *servicoRecuperacaoFotosTeste) Reconciliar(_ context.Context, u, p, k, op, alvo string) (publicacoes.ResultadoOperacaoFoto, error) {
	s.registrar(op, u, p, alvo)
	f := fotoRespostaTeste()
	return publicacoes.ResultadoOperacaoFoto{Estado: "CONFIRMADA", Foto: &f}, s.err
}
func (s *servicoRecuperacaoFotosTeste) FinalizarInicial(_ context.Context, u, p string) (publicacoes.Publicacao, error) {
	s.registrar("finalizar", u, p, "")
	return publicacoes.Publicacao{ID: p, FotosPendentes: false}, s.err
}

func (s *servicoRecuperacaoFotosTeste) RetomarFotos(ctx context.Context, u, p string) (publicacoes.Publicacao, error) {
	return s.FinalizarInicial(ctx, u, p)
}

func TestFotosPublicacoesRecuperacaoHTTP(t *testing.T) {
	for _, op := range []string{"finalizar", "retomar", "reconciliar/" + idFotoTeste} {
		for _, caso := range []struct {
			err    error
			status int
		}{
			{nil, http.StatusOK}, {publicacoes.ErrPublicacaoPropriaNaoEncontrada, http.StatusNotFound},
			{publicacoes.ErrContaInativa, http.StatusForbidden}, {publicacoes.ErrFotoInvalida, http.StatusUnprocessableEntity},
			{publicacoes.ErrOperacaoFotoRejeitada, http.StatusConflict},
		} {
			s := &servicoRecuperacaoFotosTeste{}
			s.err = caso.err
			router := novoRouterFotosTeste(s)
			req := httptest.NewRequest("POST", "/usuarios/me/publicacoes/"+publicacaoFotosTeste+"/fotos/"+op, strings.NewReader(`{"operacao":"adicionar","alvo":""}`))
			req.Header.Set("Authorization", "Bearer token-teste")
			req.Header.Set("Content-Type", "application/json")
			resp := httptest.NewRecorder()
			router.ServeHTTP(resp, req)
			if resp.Code != caso.status || s.usuarioID != usuarioFotosTeste || s.publicacaoID != publicacaoFotosTeste {
				t.Fatalf("%s: %d %s %+v", op, resp.Code, resp.Body.String(), s)
			}
			if resp.Header().Get("Cache-Control") != "no-store" || strings.Contains(resp.Body.String(), "caminho-interno") {
				t.Fatal("resposta não protege metadados privados")
			}
		}
	}
	// Rotas antigas e novas convivem sem retirar os cinco endpoints existentes.
	router := novoRouterFotosTeste(&servicoRecuperacaoFotosTeste{})
	esperadas := map[string]bool{
		"GET /usuarios/me/publicacoes/:id/fotos":                     false,
		"POST /usuarios/me/publicacoes/:id/fotos":                    false,
		"PUT /usuarios/me/publicacoes/:id/fotos/:fotoId":             false,
		"DELETE /usuarios/me/publicacoes/:id/fotos/:fotoId":          false,
		"GET /publicacoes/:id/fotos/:fotoId/conteudo":                false,
		"POST /usuarios/me/publicacoes/:id/fotos/retomar":            false,
		"POST /usuarios/me/publicacoes/:id/fotos/finalizar":          false,
		"POST /usuarios/me/publicacoes/:id/fotos/reconciliar/:chave": false,
	}
	for _, r := range router.Routes() {
		esperadas[r.Method+" "+r.Path] = true
	}
	for rota, presente := range esperadas {
		if !presente {
			t.Errorf("rota ausente: %s", rota)
		}
	}
}
