package httpapi

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
	"github.com/gin-gonic/gin"
)

type atualizadorPerfilHTTPFake struct {
	usuarioRecebido string
	corpoRecebido   string
	chamadas        int
	resposta        perfil.Perfil
	err             error
}

func (f *atualizadorPerfilHTTPFake) AtualizarPerfil(
	_ context.Context,
	usuarioID string,
	corpo []byte,
) (perfil.Perfil, error) {
	f.chamadas++
	f.usuarioRecebido = usuarioID
	f.corpoRecebido = string(corpo)
	return f.resposta, f.err
}

func criarRouterPatchPerfil(
	atualizador AtualizadorPerfil,
) *gin.Engine {
	// Reutiliza o router e os mocks de autenticação
	// já definidos em perfil_test.go.
	router := criarRouterPerfil(&consultorPerfilFake{})

	ProtectedRoutes(
		router,
		Authenticate(verificadorPerfilFake{}),
	).PATCH("/usuarios/me", PatchMeuPerfil(atualizador))

	return router
}

func executarPatchPerfil(
	router *gin.Engine,
	caminho string,
	corpo string,
	comToken bool,
) *httptest.ResponseRecorder {
	req := httptest.NewRequest(
		http.MethodPatch,
		caminho,
		strings.NewReader(corpo),
	)
	req.Header.Set("Content-Type", "application/json")

	if comToken {
		req.Header.Set(
			"Authorization",
			"Bearer token-teste",
		)
	}

	resp := httptest.NewRecorder()
	router.ServeHTTP(resp, req)
	return resp
}

func TestPatchMeuPerfilSucesso(t *testing.T) {
	fake := &atualizadorPerfilHTTPFake{
		resposta: perfil.Perfil{
			ID:        usuarioTeste,
			Email:     "ana@example.org",
			TipoConta: perfil.ContaCPF,
			Status:    perfil.StatusAtiva,
		},
	}

	router := criarRouterPatchPerfil(fake)

	resp := executarPatchPerfil(
		router,
		"/usuarios/me",
		`{"nome_completo":"Ana Maria Costa"}`,
		true,
	)

	if resp.Code != http.StatusOK {
		t.Fatalf(
			"esperado 200, recebido %d: %s",
			resp.Code, resp.Body.String(),
		)
	}

	if fake.usuarioRecebido != usuarioTeste {
		t.Fatal("handler não usou o UUID autenticado")
	}

	if fake.chamadas != 1 {
		t.Fatal("serviço deveria ser chamado uma vez")
	}

	if !strings.Contains(
		resp.Body.String(),
		`"tipo_conta":"CPF"`,
	) {
		t.Fatal("resposta não contém perfil canônico")
	}
}

func TestPatchMeuPerfilSemToken(t *testing.T) {
	fake := &atualizadorPerfilHTTPFake{}
	router := criarRouterPatchPerfil(fake)

	resp := executarPatchPerfil(
		router,
		"/usuarios/me",
		`{"nome_completo":"Ana Costa"}`,
		false,
	)

	if resp.Code != http.StatusUnauthorized {
		t.Fatalf("esperado 401, recebido %d", resp.Code)
	}

	if fake.chamadas != 0 {
		t.Fatal("serviço não deveria executar sem token")
	}
}

func TestPatchMeuPerfilRejeitaUsuarioID(t *testing.T) {
	fake := &atualizadorPerfilHTTPFake{}
	router := criarRouterPatchPerfil(fake)

	resp := executarPatchPerfil(
		router,
		"/usuarios/me?usuario_id=outro",
		`{"nome_completo":"Ana Costa"}`,
		true,
	)

	if resp.Code != http.StatusUnprocessableEntity {
		t.Fatalf("esperado 422, recebido %d", resp.Code)
	}

	if fake.chamadas != 0 {
		t.Fatal("não deveria consultar ID arbitrário")
	}
}

func TestPatchMeuPerfilMapeiaErros(t *testing.T) {
	casos := []struct {
		nome   string
		err    error
		status int
		codigo string
	}{
		{
			"JSON inválido",
			perfil.ErrJSONInvalido,
			400,
			"BAD_REQUEST",
		},
		{
			"campos inválidos",
			&perfil.ErroValidacao{
				Campos: map[string]string{
					"nome_completo": "Nome inválido.",
				},
			},
			422,
			"VALIDATION_ERROR",
		},
		{
			"PATCH vazio",
			perfil.ErrPatchInvalido,
			422,
			"VALIDATION_ERROR",
		},
		{
			"perfil inexistente",
			perfil.ErrPerfilNaoEncontrado,
			404,
			"PROFILE_NOT_FOUND",
		},
		{
			"conta excluída",
			perfil.ErrContaExcluida,
			403,
			"FORBIDDEN",
		},
		{
			"erro interno",
			errors.New("senha interna do banco"),
			500,
			"INTERNAL_ERROR",
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			fake := &atualizadorPerfilHTTPFake{
				err: caso.err,
			}
			router := criarRouterPatchPerfil(fake)

			resp := executarPatchPerfil(
				router,
				"/usuarios/me",
				`{"nome_completo":"Ana Costa"}`,
				true,
			)

			if resp.Code != caso.status {
				t.Fatalf(
					"esperado %d, recebido %d",
					caso.status, resp.Code,
				)
			}

			if !strings.Contains(
				resp.Body.String(),
				caso.codigo,
			) {
				t.Fatal("código de erro incorreto")
			}

			if caso.codigo == "VALIDATION_ERROR" &&
				caso.nome == "campos inválidos" &&
				!strings.Contains(
					resp.Body.String(),
					`"nome_completo":"Nome inválido."`,
				) {
				t.Fatal("error.fields não foi retornado")
			}

			if strings.Contains(
				resp.Body.String(),
				"senha interna do banco",
			) {
				t.Fatal("resposta expôs informação interna")
			}
		})
	}
}

func TestPatchMeuPerfilLimitaCorpo(t *testing.T) {
	fake := &atualizadorPerfilHTTPFake{}
	router := criarRouterPatchPerfil(fake)

	resp := executarPatchPerfil(
		router,
		"/usuarios/me",
		strings.Repeat("a", limitePatchPerfil+1),
		true,
	)

	if resp.Code != http.StatusBadRequest {
		t.Fatalf("esperado 400, recebido %d", resp.Code)
	}

	if fake.chamadas != 0 {
		t.Fatal("corpo excessivo chegou ao serviço")
	}
}
