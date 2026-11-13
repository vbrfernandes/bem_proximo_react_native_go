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

type verificadorPendente struct{}

func (verificadorPendente) Verify(_ context.Context, token string) (auth.Identity, error) {
	if token != "access-token" {
		return auth.Identity{}, auth.ErrInvalidToken
	}
	return auth.Identity{UserID: "user-id", Email: "pessoa@example.com"}, nil
}

type consultorPendente struct {
	err error
}

func (f consultorPendente) ConsultarPerfil(_ context.Context, usuarioID string) (perfil.Perfil, error) {
	if f.err != nil {
		return perfil.Perfil{}, f.err
	}
	return perfil.Perfil{ID: usuarioID}, nil
}

type removedorIdentidadeFalso struct {
	err      error
	chamadas int
	recebido string
}

func (f *removedorIdentidadeFalso) ExcluirUsuario(_ context.Context, userID string) error {
	f.chamadas++
	f.recebido = userID
	return f.err
}

func deleteIdentidadePendente(consultor ConsultorPerfil, removedor RemovedorIdentidade, token string) *httptest.ResponseRecorder {
	router := gin.New()
	RegisterDescartarIdentidadePendenteRoute(router, verificadorPendente{}, consultor, removedor)

	requisicao := httptest.NewRequest(http.MethodDelete, "/usuarios/me/identidade-pendente", nil)
	if token != "" {
		requisicao.Header.Set("Authorization", "Bearer "+token)
	}
	resposta := httptest.NewRecorder()
	router.ServeHTTP(resposta, requisicao)
	return resposta
}

func TestDescartarIdentidadeSemPerfilRetorna204(t *testing.T) {
	removedor := &removedorIdentidadeFalso{}
	resposta := deleteIdentidadePendente(consultorPendente{err: perfil.ErrPerfilNaoEncontrado}, removedor, "access-token")

	if resposta.Code != http.StatusNoContent {
		t.Fatalf("status = %d, corpo = %s; esperado 204", resposta.Code, resposta.Body.String())
	}
	if removedor.chamadas != 1 || removedor.recebido != "user-id" {
		t.Fatalf("removedor chamado %d vezes com %q; esperado 1 vez com o ID do token", removedor.chamadas, removedor.recebido)
	}
}

func TestDescartarIdentidadeComPerfilRetorna409SemApagar(t *testing.T) {
	for _, consultor := range []consultorPendente{{}, {err: perfil.ErrContaExcluida}} {
		removedor := &removedorIdentidadeFalso{}
		resposta := deleteIdentidadePendente(consultor, removedor, "access-token")

		if resposta.Code != http.StatusConflict || !strings.Contains(resposta.Body.String(), "PROFILE_ALREADY_EXISTS") {
			t.Fatalf("status = %d, corpo = %s; esperado 409 PROFILE_ALREADY_EXISTS", resposta.Code, resposta.Body.String())
		}
		if removedor.chamadas != 0 {
			t.Fatal("conta com perfil não pode ser apagada")
		}
	}
}

func TestDescartarIdentidadeSemTokenRetorna401(t *testing.T) {
	removedor := &removedorIdentidadeFalso{}
	resposta := deleteIdentidadePendente(consultorPendente{err: perfil.ErrPerfilNaoEncontrado}, removedor, "")

	if resposta.Code != http.StatusUnauthorized || removedor.chamadas != 0 {
		t.Fatalf("status = %d, chamadas = %d; esperado 401 sem apagar", resposta.Code, removedor.chamadas)
	}
}

func TestDescartarIdentidadeFalhaAoConsultarPerfilRetorna500SemApagar(t *testing.T) {
	removedor := &removedorIdentidadeFalso{}
	resposta := deleteIdentidadePendente(consultorPendente{err: errors.New("banco fora")}, removedor, "access-token")

	if resposta.Code != http.StatusInternalServerError || removedor.chamadas != 0 {
		t.Fatalf("status = %d, chamadas = %d; esperado 500 sem apagar", resposta.Code, removedor.chamadas)
	}
}

func TestDescartarIdentidadeSemChaveSecretaRetorna503(t *testing.T) {
	resposta := deleteIdentidadePendente(consultorPendente{err: perfil.ErrPerfilNaoEncontrado}, nil, "access-token")

	if resposta.Code != http.StatusServiceUnavailable {
		t.Fatalf("status = %d; esperado 503", resposta.Code)
	}
}

func TestDescartarIdentidadeFalhaNoSupabaseRetorna500(t *testing.T) {
	removedor := &removedorIdentidadeFalso{err: auth.ErrAuthUnavailable}
	resposta := deleteIdentidadePendente(consultorPendente{err: perfil.ErrPerfilNaoEncontrado}, removedor, "access-token")

	if resposta.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d; esperado 500", resposta.Code)
	}
}
