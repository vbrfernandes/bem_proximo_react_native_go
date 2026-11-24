package httpapi

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/enderecos"
	"github.com/gin-gonic/gin"
)

const enderecoRotaTeste = "7f1d2c3b-4a5e-4f60-8b71-92a3b4c5d6e7"

// servicoEnderecosFake guarda o que recebeu e devolve o erro configurado.
type servicoEnderecosFake struct {
	usuario  string
	endereco string
	corpo    string
	err      error
}

func (f *servicoEnderecosFake) Listar(_ context.Context, usuarioID string) ([]enderecos.Endereco, error) {
	f.usuario = usuarioID
	if f.err != nil {
		return nil, f.err
	}
	return []enderecos.Endereco{{ID: enderecoRotaTeste, CEP: "30140071", Principal: true}}, nil
}

func (f *servicoEnderecosFake) Criar(_ context.Context, usuarioID string, corpo []byte) (enderecos.Endereco, error) {
	f.usuario, f.corpo = usuarioID, string(corpo)
	return enderecos.Endereco{ID: enderecoRotaTeste}, f.err
}

func (f *servicoEnderecosFake) Atualizar(_ context.Context, usuarioID, id string, corpo []byte) (enderecos.Endereco, error) {
	f.usuario, f.endereco, f.corpo = usuarioID, id, string(corpo)
	return enderecos.Endereco{ID: id}, f.err
}

func (f *servicoEnderecosFake) DefinirPrincipal(_ context.Context, usuarioID, id string) (enderecos.Endereco, error) {
	f.usuario, f.endereco = usuarioID, id
	return enderecos.Endereco{ID: id, Principal: true}, f.err
}

func routerEnderecos(servico ServicoEnderecos) *gin.Engine {
	gin.SetMode(gin.TestMode)
	router := NewRouter(pingerPerfilFake{}, pingerPerfilFake{})
	RegisterEnderecosRoutes(router, verificadorPerfilFake{}, servico)
	return router
}

func requisicaoEndereco(router *gin.Engine, metodo, caminho, corpo string, comToken bool) *httptest.ResponseRecorder {
	req := httptest.NewRequest(metodo, caminho, strings.NewReader(corpo))
	if comToken {
		req.Header.Set("Authorization", "Bearer token-teste")
	}
	if corpo != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	resp := httptest.NewRecorder()
	router.ServeHTTP(resp, req)
	return resp
}

func codigoErro(t *testing.T, resp *httptest.ResponseRecorder) (string, map[string]string) {
	t.Helper()
	var corpo struct {
		Error struct {
			Code   string            `json:"code"`
			Fields map[string]string `json:"fields"`
		} `json:"error"`
	}
	if err := json.Unmarshal(resp.Body.Bytes(), &corpo); err != nil {
		t.Fatalf("resposta não é JSON: %s", resp.Body.String())
	}
	return corpo.Error.Code, corpo.Error.Fields
}

func TestEnderecosUsamUsuarioDoToken(t *testing.T) {
	servico := &servicoEnderecosFake{}
	router := routerEnderecos(servico)

	resp := requisicaoEndereco(router, http.MethodGet, "/usuarios/me/enderecos", "", true)
	if resp.Code != http.StatusOK || servico.usuario != usuarioTeste {
		t.Fatalf("GET: %d %s", resp.Code, resp.Body.String())
	}
	var lista struct {
		Enderecos []enderecos.Endereco `json:"enderecos"`
	}
	if err := json.Unmarshal(resp.Body.Bytes(), &lista); err != nil || len(lista.Enderecos) != 1 ||
		!lista.Enderecos[0].Principal {
		t.Fatalf("lista incorreta: %s", resp.Body.String())
	}

	resp = requisicaoEndereco(router, http.MethodPost, "/usuarios/me/enderecos", `{"cep":"30140071"}`, true)
	if resp.Code != http.StatusCreated || servico.corpo != `{"cep":"30140071"}` {
		t.Fatalf("POST: %d %s", resp.Code, resp.Body.String())
	}

	resp = requisicaoEndereco(router, http.MethodPatch, "/usuarios/me/enderecos/"+enderecoRotaTeste, `{"numero":"1"}`, true)
	if resp.Code != http.StatusOK || servico.endereco != enderecoRotaTeste {
		t.Fatalf("PATCH: %d %s", resp.Code, resp.Body.String())
	}

	resp = requisicaoEndereco(router, http.MethodPut, "/usuarios/me/enderecos/"+enderecoRotaTeste+"/principal", "", true)
	if resp.Code != http.StatusOK || servico.endereco != enderecoRotaTeste {
		t.Fatalf("PUT principal: %d %s", resp.Code, resp.Body.String())
	}
}

func TestEnderecosExigemToken(t *testing.T) {
	servico := &servicoEnderecosFake{}
	router := routerEnderecos(servico)

	resp := requisicaoEndereco(router, http.MethodGet, "/usuarios/me/enderecos", "", false)
	if resp.Code != http.StatusUnauthorized || servico.usuario != "" {
		t.Fatalf("sem token: %d", resp.Code)
	}
}

func TestEnderecosRecusamQueryEContentType(t *testing.T) {
	servico := &servicoEnderecosFake{}
	router := routerEnderecos(servico)

	resp := requisicaoEndereco(router, http.MethodGet, "/usuarios/me/enderecos?usuario_id=outro", "", true)
	if resp.Code != http.StatusUnprocessableEntity || servico.usuario != "" {
		t.Fatalf("query: %d", resp.Code)
	}

	req := httptest.NewRequest(http.MethodPost, "/usuarios/me/enderecos", strings.NewReader(`{}`))
	req.Header.Set("Authorization", "Bearer token-teste")
	req.Header.Set("Content-Type", "text/plain")
	resp = httptest.NewRecorder()
	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusBadRequest {
		t.Fatalf("content-type: %d", resp.Code)
	}

	grande := `{"cep":"` + strings.Repeat("1", 20*1024) + `"}`
	resp = requisicaoEndereco(router, http.MethodPost, "/usuarios/me/enderecos", grande, true)
	if resp.Code != http.StatusBadRequest {
		t.Fatalf("corpo grande: %d", resp.Code)
	}
}

func TestEnderecosMapeiamErros(t *testing.T) {
	casos := []struct {
		nome   string
		err    error
		status int
		codigo string
	}{
		{"validação", &enderecos.ErroValidacao{Campos: map[string]string{"cep": "CEP deve conter 8 dígitos."}},
			http.StatusUnprocessableEntity, "VALIDATION_ERROR"},
		{"json", enderecos.ErrJSONInvalido, http.StatusBadRequest, "BAD_REQUEST"},
		{"patch vazio", enderecos.ErrDadosInvalidos, http.StatusUnprocessableEntity, "VALIDATION_ERROR"},
		{"sem perfil", enderecos.ErrPerfilNaoEncontrado, http.StatusNotFound, "PROFILE_NOT_FOUND"},
		{"conta excluída", enderecos.ErrContaExcluida, http.StatusForbidden, "FORBIDDEN"},
		{"outro dono", enderecos.ErrEnderecoNaoEncontrado, http.StatusNotFound, "ADDRESS_NOT_FOUND"},
		{"limite", enderecos.ErrLimiteEnderecos, http.StatusConflict, "ADDRESS_LIMIT_REACHED"},
		{"banco", context.DeadlineExceeded, http.StatusInternalServerError, "INTERNAL_ERROR"},
	}
	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			router := routerEnderecos(&servicoEnderecosFake{err: caso.err})
			resp := requisicaoEndereco(router, http.MethodPatch,
				"/usuarios/me/enderecos/"+enderecoRotaTeste, `{"numero":"1"}`, true)
			codigo, campos := codigoErro(t, resp)
			if resp.Code != caso.status || codigo != caso.codigo {
				t.Fatalf("esperado %d %s, obtido %d %s", caso.status, caso.codigo, resp.Code, codigo)
			}
			if caso.codigo == "VALIDATION_ERROR" && caso.err != enderecos.ErrDadosInvalidos && campos["cep"] == "" {
				t.Fatalf("fields deveria apontar o cep: %v", campos)
			}
		})
	}
}
