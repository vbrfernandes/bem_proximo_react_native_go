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

const usuarioTeste = "550e8400-e29b-41d4-a716-446655440001"

// Serviço falso: não acessa banco.
type consultorPerfilFake struct {
	usuarioRecebido string
	resultado       perfil.Perfil
	err             error
}

func (f *consultorPerfilFake) ConsultarPerfil(
	_ context.Context,
	usuarioID string,
) (perfil.Perfil, error) {
	f.usuarioRecebido = usuarioID
	return f.resultado, f.err
}

// Verificador falso: representa uma identidade autenticada.
type verificadorPerfilFake struct{}

func (verificadorPerfilFake) Verify(
	_ context.Context,
	_ string,
) (auth.Identity, error) {
	return auth.Identity{
		UserID: usuarioTeste,
		Email:  "ana@example.org",
	}, nil
}

type pingerPerfilFake struct{}

func (pingerPerfilFake) Ping(context.Context) error {
	return nil
}

func criarRouterPerfil(consultor ConsultorPerfil) *gin.Engine {
	gin.SetMode(gin.TestMode)

	router := NewRouter(
		pingerPerfilFake{},
		pingerPerfilFake{},
	)

	ProtectedRoutes(
		router,
		Authenticate(verificadorPerfilFake{}),
	).GET("/usuarios/me", GetMeuPerfil(consultor))

	return router
}

func TestGetMeuPerfilUsaUsuarioDoToken(t *testing.T) {
	consultor := &consultorPerfilFake{
		resultado: perfil.Perfil{
			ID:        usuarioTeste,
			Email:     "ana@example.org",
			TipoConta: perfil.ContaCPF,
			Status:    perfil.StatusAtiva,
		},
	}

	router := criarRouterPerfil(consultor)

	req := httptest.NewRequest(
		http.MethodGet,
		"/usuarios/me",
		nil,
	)
	req.Header.Set("Authorization", "Bearer token-teste")

	resp := httptest.NewRecorder()
	router.ServeHTTP(resp, req)

	if resp.Code != http.StatusOK {
		t.Fatalf("status inesperado: %d", resp.Code)
	}

	if consultor.usuarioRecebido != usuarioTeste {
		t.Fatal("consulta não utilizou o usuário autenticado")
	}

	if !strings.Contains(
		resp.Body.String(),
		`"tipo_conta":"CPF"`,
	) {
		t.Fatal("perfil não foi retornado corretamente")
	}
}

func TestGetMeuPerfilSemToken(t *testing.T) {
	router := criarRouterPerfil(&consultorPerfilFake{})

	req := httptest.NewRequest(
		http.MethodGet,
		"/usuarios/me",
		nil,
	)

	resp := httptest.NewRecorder()
	router.ServeHTTP(resp, req)

	if resp.Code != http.StatusUnauthorized {
		t.Fatalf("esperado 401, recebido %d", resp.Code)
	}
}

func TestGetMeuPerfilNaoAceitaUsuarioID(t *testing.T) {
	consultor := &consultorPerfilFake{}
	router := criarRouterPerfil(consultor)

	req := httptest.NewRequest(
		http.MethodGet,
		"/usuarios/me?usuario_id=outro-usuario",
		nil,
	)
	req.Header.Set("Authorization", "Bearer token-teste")

	resp := httptest.NewRecorder()
	router.ServeHTTP(resp, req)

	if resp.Code != http.StatusUnprocessableEntity {
		t.Fatalf("esperado 422, recebido %d", resp.Code)
	}

	if consultor.usuarioRecebido != "" {
		t.Fatal("não deveria consultar ID enviado pelo cliente")
	}
}

func TestGetMeuPerfilTrataErros(t *testing.T) {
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
			"conta excluída",
			perfil.ErrContaExcluida,
			403,
			"FORBIDDEN",
		},
		{
			"erro interno",
			errors.New("segredo interno do banco"),
			500,
			"INTERNAL_ERROR",
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			consultor := &consultorPerfilFake{err: caso.err}
			router := criarRouterPerfil(consultor)

			req := httptest.NewRequest(
				http.MethodGet,
				"/usuarios/me",
				nil,
			)
			req.Header.Set("Authorization", "Bearer token-teste")

			resp := httptest.NewRecorder()
			router.ServeHTTP(resp, req)

			if resp.Code != caso.status {
				t.Fatalf(
					"esperado %d, recebido %d",
					caso.status,
					resp.Code,
				)
			}

			if !strings.Contains(resp.Body.String(), caso.codigo) {
				t.Fatal("código de erro incorreto")
			}

			if strings.Contains(
				resp.Body.String(),
				"segredo interno do banco",
			) {
				t.Fatal("resposta expôs informação interna")
			}
		})
	}
}
