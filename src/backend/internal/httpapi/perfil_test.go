package httpapi

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/usuarios"
	"github.com/gin-gonic/gin"
)

type fakeCadastro struct {
	err       error
	recebido  usuarios.Cadastro
	chamadas  int
	perfil    usuarios.Perfil
	buscarErr error
}

func (f *fakeCadastro) Criar(_ context.Context, _ auth.Identity, cadastro usuarios.Cadastro) error {
	f.chamadas++
	f.recebido = cadastro
	return f.err
}

func (f *fakeCadastro) BuscarPerfil(_ context.Context, _ string) (usuarios.Perfil, error) {
	if f.buscarErr != nil {
		return usuarios.Perfil{}, f.buscarErr
	}
	return f.perfil, nil
}

const corpoCPFValido = `{
  "tipo_conta": "CPF",
  "nome_completo": "Ana Costa",
  "cpf": "52998224725",
  "telefone": "+5531999998888",
  "endereco": {
    "cep": "30140071",
    "logradouro": "Rua dos Timbiras",
    "numero": "120",
    "bairro": "Funcionários",
    "cidade": "Belo Horizonte",
    "estado": "MG",
    "complemento": "Apto 202"
  }
}`

func perfilCPFGravado() usuarios.Perfil {
	telefone := "+5531999998888"
	complemento := "Apto 202"
	return usuarios.Perfil{
		ID:           "user-id",
		Email:        "pessoa@example.com",
		Telefone:     &telefone,
		Status:       "ATIVA",
		CriadoEm:     time.Date(2026, 10, 20, 22, 30, 0, 0, time.UTC),
		AtualizadoEm: time.Date(2026, 10, 20, 22, 30, 0, 0, time.UTC),
		Endereco: usuarios.Endereco{
			CEP: "30140071", Logradouro: "Rua dos Timbiras", Numero: "120",
			Bairro: "Funcionários", Cidade: "Belo Horizonte", Estado: "MG",
			Complemento: &complemento,
		},
		TipoConta: usuarios.ContaCPF,
		DadosCPF:  &usuarios.DadosCPF{NomeCompleto: "Ana Costa", CPF: "52998224725"},
	}
}

func perfilRouter(verifier *fakeVerifier, repo *fakeCadastro) *gin.Engine {
	router := gin.New()
	RegisterPerfilRoutes(router, verifier, repo)
	return router
}

func postPerfil(router *gin.Engine, corpo string) *httptest.ResponseRecorder {
	requisicao := httptest.NewRequest(http.MethodPost, "/usuarios/perfil", strings.NewReader(corpo))
	requisicao.Header.Set("Authorization", "Bearer access-token")
	resposta := httptest.NewRecorder()
	router.ServeHTTP(resposta, requisicao)
	return resposta
}

func getMe(router *gin.Engine) *httptest.ResponseRecorder {
	requisicao := httptest.NewRequest(http.MethodGet, "/usuarios/me", nil)
	requisicao.Header.Set("Authorization", "Bearer access-token")
	resposta := httptest.NewRecorder()
	router.ServeHTTP(resposta, requisicao)
	return resposta
}

func novoVerificador() *fakeVerifier {
	return &fakeVerifier{identity: auth.Identity{UserID: "user-id", Email: "pessoa@example.com"}}
}

func TestPerfilCPFCriaPerfilComDadosDoBanco(t *testing.T) {
	repo := &fakeCadastro{perfil: perfilCPFGravado()}
	resposta := postPerfil(perfilRouter(novoVerificador(), repo), corpoCPFValido)

	if resposta.Code != http.StatusCreated {
		t.Fatalf("status = %d, esperado 201; corpo: %s", resposta.Code, resposta.Body.String())
	}
	if repo.recebido.TipoConta != usuarios.ContaCPF || repo.recebido.DadosCPF == nil {
		t.Fatalf("cadastro recebido incorreto: %+v", repo.recebido)
	}
	corpo := resposta.Body.String()
	for _, esperado := range []string{`"status":"ATIVA"`, `"id":"user-id"`, `"criado_em":"2026-10-20T22:30:00Z"`, `"excluido_em":null`, `"dados_cnpj":null`} {
		if !strings.Contains(corpo, esperado) {
			t.Fatalf("resposta sem %s: %s", esperado, corpo)
		}
	}
}

func TestPerfilFalhaAoLerPerfilGravadoRetorna500(t *testing.T) {
	repo := &fakeCadastro{buscarErr: errors.New("conexão perdida")}
	resposta := postPerfil(perfilRouter(novoVerificador(), repo), corpoCPFValido)

	if resposta.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, esperado 500", resposta.Code)
	}
}

func TestPerfilSemTokenRetorna401SemChamarRepositorio(t *testing.T) {
	repo := &fakeCadastro{}
	requisicao := httptest.NewRequest(http.MethodPost, "/usuarios/perfil", strings.NewReader(corpoCPFValido))
	resposta := httptest.NewRecorder()
	perfilRouter(novoVerificador(), repo).ServeHTTP(resposta, requisicao)

	if resposta.Code != http.StatusUnauthorized || repo.chamadas != 0 {
		t.Fatalf("status = %d, chamadas = %d; esperado 401 sem chamar repositório", resposta.Code, repo.chamadas)
	}
}

func TestPerfilErrosDeCorpo(t *testing.T) {
	casos := []struct {
		nome   string
		corpo  string
		status int
		codigo string
	}{
		{"JSON malformado", `{"tipo_conta":`, http.StatusBadRequest, "BAD_REQUEST"},
		{"corpo nao e objeto", `["CPF"]`, http.StatusBadRequest, "BAD_REQUEST"},
		{"campo nao previsto", `{"tipo_conta":"CPF","senha":"Segredo123"}`, http.StatusUnprocessableEntity, "VALIDATION_ERROR"},
		{"conteudo apos o objeto", corpoCPFValido + `{}`, http.StatusBadRequest, "BAD_REQUEST"},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			repo := &fakeCadastro{}
			resposta := postPerfil(perfilRouter(novoVerificador(), repo), caso.corpo)

			if resposta.Code != caso.status || !containsErrorCode(resposta.Body.String(), caso.codigo) {
				t.Fatalf("status = %d, corpo = %s; esperado %d %s", resposta.Code, resposta.Body.String(), caso.status, caso.codigo)
			}
			if repo.chamadas != 0 {
				t.Fatal("repositório não deveria ser chamado com corpo inválido")
			}
		})
	}
}

func TestPerfilMapeiaErrosDoRepositorio(t *testing.T) {
	casos := []struct {
		nome   string
		err    error
		status int
		codigo string
	}{
		{"perfil ja existe", usuarios.ErrPerfilJaExiste, http.StatusConflict, "PROFILE_ALREADY_EXISTS"},
		{"documento ja existe", usuarios.ErrDocumentoJaExiste, http.StatusConflict, "DOCUMENT_ALREADY_EXISTS"},
		{"e-mail ja existe", usuarios.ErrEmailJaExiste, http.StatusConflict, "EMAIL_ALREADY_EXISTS"},
		{"identidade inexistente", usuarios.ErrIdentidadeSemAuth, http.StatusUnauthorized, "UNAUTHENTICATED"},
		{"erro inesperado", errors.New("falha de rede"), http.StatusInternalServerError, "INTERNAL_ERROR"},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			repo := &fakeCadastro{err: caso.err}
			resposta := postPerfil(perfilRouter(novoVerificador(), repo), corpoCPFValido)

			if resposta.Code != caso.status || !containsErrorCode(resposta.Body.String(), caso.codigo) {
				t.Fatalf("status = %d, corpo = %s; esperado %d %s", resposta.Code, resposta.Body.String(), caso.status, caso.codigo)
			}
		})
	}
}

func TestPerfilCampoInvalidoDevolveFields(t *testing.T) {
	repo := &fakeCadastro{err: fmt.Errorf("%w: cpf", usuarios.ErrCadastroInvalido)}

	resposta := postPerfil(perfilRouter(novoVerificador(), repo), corpoCPFValido)

	if resposta.Code != http.StatusUnprocessableEntity || !strings.Contains(resposta.Body.String(), `"cpf":`) {
		t.Fatalf("status = %d, corpo = %s; esperado 422 com fields.cpf", resposta.Code, resposta.Body.String())
	}
}

func TestPerfilInstituicaoEhEnviadaSemResponsavel(t *testing.T) {
	corpo := `{
	  "tipo_conta": "CNPJ",
	  "razao_social": "Associação Exemplo",
	  "nome_fantasia": "Rede Exemplo",
	  "cnpj": "11444777000161",
	  "instituicao": {"tipo_instituicao": "ONG"},
	  "endereco": {"cep": "30110000", "logradouro": "Rua da Bahia", "numero": "80", "bairro": "Centro", "cidade": "Belo Horizonte", "estado": "MG"}
	}`
	repo := &fakeCadastro{}
	postPerfil(perfilRouter(novoVerificador(), repo), corpo)

	if repo.recebido.Instituicao == nil || repo.recebido.Instituicao.NomeResponsavel != "" {
		t.Fatalf("instituição deveria chegar ao repositório sem responsável: %+v", repo.recebido.Instituicao)
	}
}

func TestGetMeRetornaPerfilGravado(t *testing.T) {
	repo := &fakeCadastro{perfil: perfilCPFGravado()}
	resposta := getMe(perfilRouter(novoVerificador(), repo))

	if resposta.Code != http.StatusOK || !strings.Contains(resposta.Body.String(), `"tipo_conta":"CPF"`) {
		t.Fatalf("status = %d, corpo = %s; esperado 200 com perfil CPF", resposta.Code, resposta.Body.String())
	}
}

func TestGetMeSemPerfilRetorna404(t *testing.T) {
	repo := &fakeCadastro{buscarErr: usuarios.ErrPerfilNaoEncontrado}
	resposta := getMe(perfilRouter(novoVerificador(), repo))

	if resposta.Code != http.StatusNotFound || !containsErrorCode(resposta.Body.String(), "PROFILE_NOT_FOUND") {
		t.Fatalf("status = %d, corpo = %s; esperado 404 PROFILE_NOT_FOUND", resposta.Code, resposta.Body.String())
	}
}

func TestGetMeFalhaInesperadaRetorna500(t *testing.T) {
	repo := &fakeCadastro{buscarErr: errors.New("falha")}
	resposta := getMe(perfilRouter(novoVerificador(), repo))

	if resposta.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, esperado 500", resposta.Code)
	}
}
