package httpapi

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
	"github.com/gin-gonic/gin"
)

type excluidorContaHTTPFake struct {
	usuarioID string
	chamadas  int
	err       error
}

func (f *excluidorContaHTTPFake) ExcluirConta(
	_ context.Context,
	usuarioID string,
) error {
	f.chamadas++
	f.usuarioID = usuarioID
	return f.err
}

func executarDeleteConta(
	fake *excluidorContaHTTPFake,
	caminho string,
	token bool,
) *httptest.ResponseRecorder {
	gin.SetMode(gin.TestMode)

	router := NewRouter(
		pingerPerfilFake{},
		pingerPerfilFake{},
	)

	ProtectedRoutes(
		router,
		Authenticate(verificadorPerfilFake{}),
	).DELETE("/usuarios/me", DeleteMinhaConta(fake))

	req := httptest.NewRequest(http.MethodDelete, caminho, nil)

	if token {
		req.Header.Set("Authorization", "Bearer token-teste")
	}

	resp := httptest.NewRecorder()
	router.ServeHTTP(resp, req)
	return resp
}

func TestDeleteMinhaContaSucesso(t *testing.T) {
	fake := &excluidorContaHTTPFake{}

	resp := executarDeleteConta(fake, "/usuarios/me", true)

	if resp.Code != http.StatusNoContent {
		t.Fatalf("esperado 204; recebido %d", resp.Code)
	}

	if fake.chamadas != 1 || fake.usuarioID != usuarioTeste {
		t.Fatal("exclusao deve usar o UUID autenticado")
	}

	if resp.Body.Len() != 0 {
		t.Fatal("resposta 204 nao deve conter corpo")
	}
}

func TestDeleteMinhaContaSemToken(t *testing.T) {
	fake := &excluidorContaHTTPFake{}

	resp := executarDeleteConta(fake, "/usuarios/me", false)

	if resp.Code != http.StatusUnauthorized || fake.chamadas != 0 {
		t.Fatal("exclusao sem autenticacao deveria ser bloqueada")
	}
}

func TestDeleteMinhaContaRejeitaOutroUsuario(t *testing.T) {
	fake := &excluidorContaHTTPFake{}

	resp := executarDeleteConta(
		fake, "/usuarios/me?usuario_id=outro", true,
	)

	if resp.Code != http.StatusUnprocessableEntity ||
		fake.chamadas != 0 {
		t.Fatal("nao deve aceitar ID arbitrario")
	}
}

func TestDeleteMinhaContaMapeiaErros(t *testing.T) {
	casos := []struct {
		nome   string
		err    error
		status int
		codigo string
	}{
		{
			"perfil inexistente",
			perfil.ErrPerfilNaoEncontrado,
			404,
			"PROFILE_NOT_FOUND",
		},
		{
			"conta excluida",
			perfil.ErrContaExcluida,
			403,
			"FORBIDDEN",
		},
		{
			"Supabase indisponivel",
			auth.ErrAdminIndisponivel,
			503,
			"SERVICE_UNAVAILABLE",
		},
		{
			"erro interno",
			errors.New("detalhe confidencial"),
			500,
			"INTERNAL_ERROR",
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			fake := &excluidorContaHTTPFake{err: caso.err}

			resp := executarDeleteConta(
				fake, "/usuarios/me", true,
			)

			if resp.Code != caso.status {
				t.Fatalf("esperado %d; recebido %d",
					caso.status, resp.Code)
			}

			if !strings.Contains(resp.Body.String(), caso.codigo) {
				t.Fatal("codigo de erro incorreto")
			}

			if strings.Contains(
				resp.Body.String(), "detalhe confidencial",
			) {
				t.Fatal("resposta expos erro interno")
			}
		})
	}
}
