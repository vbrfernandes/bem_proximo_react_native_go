package httpapi

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"encoding/base64"
	"encoding/json"
	"time"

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

// Token apenas para testes com o verificador simulado.
// Não possui assinatura criptográfica válida.
func tokenSenhaRecenteTeste(idade time.Duration) string {
	claims := map[string]any{
		"sub":        usuarioTeste,
		"role":       "authenticated",
		"session_id": "550e8400-e29b-41d4-a716-446655440002",
		"amr": []map[string]any{
			{
				"method": "password",
				"timestamp": time.Now().
					Add(-idade).
					Unix(),
			},
		},
	}

	payload, err := json.Marshal(claims)
	if err != nil {
		panic(err)
	}

	return "e30." +
		base64.RawURLEncoding.EncodeToString(payload) +
		".assinatura-simulada"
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

		req.Header.Set(
			"Authorization",
			"Bearer "+tokenSenhaRecenteTeste(30*time.Second),
		)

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

func TestDeleteMinhaContaExigeSenhaRecente(t *testing.T) {
	gin.SetMode(gin.TestMode)

	fake := &excluidorContaHTTPFake{}

	router := NewRouter(
		pingerPerfilFake{},
		pingerPerfilFake{},
	)

	ProtectedRoutes(
		router,
		Authenticate(verificadorPerfilFake{}),
	).DELETE(
		"/usuarios/me",
		DeleteMinhaConta(fake),
	)

	// Simula autenticação por senha há dez minutos.
	tokenAntigo := tokenSenhaRecenteTeste(10 * time.Minute)

	req := httptest.NewRequest(
		http.MethodDelete,
		"/usuarios/me",
		nil,
	)

	req.Header.Set(
		"Authorization",
		"Bearer "+tokenAntigo,
	)

	resp := httptest.NewRecorder()
	router.ServeHTTP(resp, req)

	if resp.Code != http.StatusForbidden {
		t.Fatalf(
			"esperado 403, recebido %d",
			resp.Code,
		)
	}

	if fake.chamadas != 0 {
		t.Fatal(
			"exclusao nao pode executar com senha antiga",
		)
	}

	if !strings.Contains(
		resp.Body.String(),
		"RECENT_AUTH_REQUIRED",
	) {
		t.Fatal("codigo de erro incorreto")
	}
}
