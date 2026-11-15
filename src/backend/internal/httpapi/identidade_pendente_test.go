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

// travaFalsa registra se a consulta e a exclusão rodaram dentro da trava.
type travaFalsa struct {
	err      error
	chamadas int
	recebido string
	dentro   bool
}

func (f *travaFalsa) ComCadastroTravado(ctx context.Context, usuarioID string, acao func(context.Context) error) error {
	f.chamadas++
	f.recebido = usuarioID
	if f.err != nil {
		return f.err
	}
	f.dentro = true
	defer func() { f.dentro = false }()
	return acao(ctx)
}

// removedorQueConfereTrava falha o teste se for chamado fora da trava.
type removedorQueConfereTrava struct {
	t     *testing.T
	trava *travaFalsa
	removedorIdentidadeFalso
}

func (f *removedorQueConfereTrava) ExcluirUsuario(ctx context.Context, userID string) error {
	if !f.trava.dentro {
		f.t.Error("a identidade só pode ser apagada com o cadastro travado")
	}
	return f.removedorIdentidadeFalso.ExcluirUsuario(ctx, userID)
}

func deleteIdentidadePendente(consultor ConsultorPerfil, removedor RemovedorIdentidade, token string) *httptest.ResponseRecorder {
	return deleteIdentidadeComTrava(consultor, &travaFalsa{}, removedor, token)
}

func deleteIdentidadeComTrava(consultor ConsultorPerfil, trava TravaCadastro, removedor RemovedorIdentidade, token string) *httptest.ResponseRecorder {
	router := gin.New()
	RegisterDescartarIdentidadePendenteRoute(router, verificadorPendente{}, consultor, trava, removedor)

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

func TestDescartarIdentidadeApagaSoComCadastroTravado(t *testing.T) {
	trava := &travaFalsa{}
	removedor := &removedorQueConfereTrava{t: t, trava: trava}
	resposta := deleteIdentidadeComTrava(consultorPendente{err: perfil.ErrPerfilNaoEncontrado}, trava, removedor, "access-token")

	if resposta.Code != http.StatusNoContent {
		t.Fatalf("status = %d; esperado 204", resposta.Code)
	}
	if trava.chamadas != 1 || trava.recebido != "user-id" || removedor.chamadas != 1 {
		t.Fatalf("trava chamada %d vezes com %q, removedor %d vezes", trava.chamadas, trava.recebido, removedor.chamadas)
	}
}

func TestDescartarIdentidadeFalhaNaTravaRetorna500SemApagar(t *testing.T) {
	removedor := &removedorIdentidadeFalso{}
	trava := &travaFalsa{err: errors.New("banco fora")}
	resposta := deleteIdentidadeComTrava(consultorPendente{err: perfil.ErrPerfilNaoEncontrado}, trava, removedor, "access-token")

	if resposta.Code != http.StatusInternalServerError || removedor.chamadas != 0 {
		t.Fatalf("status = %d, chamadas = %d; esperado 500 sem apagar", resposta.Code, removedor.chamadas)
	}
}
