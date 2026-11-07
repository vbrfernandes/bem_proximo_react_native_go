package httpapi

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/usuarios"
	"github.com/gin-gonic/gin"
)

type criadorFalso struct {
	err      error
	recebido usuarios.Cadastro
	chamadas int
}

func (f *criadorFalso) Criar(_ context.Context, _ auth.Identity, cadastro usuarios.Cadastro) error {
	f.chamadas++
	f.recebido = cadastro
	return f.err
}

type consultorFalso struct {
	err error
}

func (f *consultorFalso) ConsultarPerfil(_ context.Context, usuarioID string) (perfil.Perfil, error) {
	if f.err != nil {
		return perfil.Perfil{}, f.err
	}
	return perfil.Perfil{ID: usuarioID, Email: "pessoa@example.com", Status: "ATIVA"}, nil
}

const corpoCPFValidoCadastro = `{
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

func cadastroRouter(verificador *fakeVerifier, criador *criadorFalso, consultor *consultorFalso) *gin.Engine {
	router := gin.New()
	RegisterCadastroPerfilRoute(router, verificador, criador, consultor)
	return router
}

func postCadastro(router *gin.Engine, corpo string) *httptest.ResponseRecorder {
	requisicao := httptest.NewRequest(http.MethodPost, "/usuarios/perfil", strings.NewReader(corpo))
	requisicao.Header.Set("Authorization", "Bearer access-token")
	resposta := httptest.NewRecorder()
	router.ServeHTTP(resposta, requisicao)
	return resposta
}

func novoVerificadorCadastro() *fakeVerifier {
	return &fakeVerifier{identity: auth.Identity{UserID: "user-id", Email: "pessoa@example.com"}}
}

func TestCadastroCPFRetornaPerfilDoServico(t *testing.T) {
	criador := &criadorFalso{}
	resposta := postCadastro(cadastroRouter(novoVerificadorCadastro(), criador, &consultorFalso{}), corpoCPFValidoCadastro)

	if resposta.Code != http.StatusCreated || !strings.Contains(resposta.Body.String(), `"id":"user-id"`) {
		t.Fatalf("status = %d, corpo = %s; esperado 201 com o perfil", resposta.Code, resposta.Body.String())
	}
	if criador.recebido.TipoConta != usuarios.ContaCPF || criador.recebido.DadosCPF == nil {
		t.Fatalf("cadastro recebido incorreto: %+v", criador.recebido)
	}
}

func TestCadastroFalhaAoLerPerfilRetorna500(t *testing.T) {
	resposta := postCadastro(
		cadastroRouter(novoVerificadorCadastro(), &criadorFalso{}, &consultorFalso{err: errors.New("falha")}),
		corpoCPFValidoCadastro,
	)

	if resposta.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, esperado 500", resposta.Code)
	}
}

func TestCadastroSemTokenRetorna401SemChamarCriador(t *testing.T) {
	criador := &criadorFalso{}
	requisicao := httptest.NewRequest(http.MethodPost, "/usuarios/perfil", strings.NewReader(corpoCPFValidoCadastro))
	resposta := httptest.NewRecorder()
	cadastroRouter(novoVerificadorCadastro(), criador, &consultorFalso{}).ServeHTTP(resposta, requisicao)

	if resposta.Code != http.StatusUnauthorized || criador.chamadas != 0 {
		t.Fatalf("status = %d, chamadas = %d; esperado 401 sem chamar o criador", resposta.Code, criador.chamadas)
	}
}

func TestCadastroErrosDeCorpo(t *testing.T) {
	casos := []struct {
		nome   string
		corpo  string
		status int
		codigo string
	}{
		{"JSON malformado", `{"tipo_conta":`, http.StatusBadRequest, "BAD_REQUEST"},
		{"corpo nao e objeto", `["CPF"]`, http.StatusBadRequest, "BAD_REQUEST"},
		{"campo nao previsto", `{"tipo_conta":"CPF","senha":"Segredo123"}`, http.StatusUnprocessableEntity, "VALIDATION_ERROR"},
		{"conteudo apos o objeto", corpoCPFValidoCadastro + `{}`, http.StatusBadRequest, "BAD_REQUEST"},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			criador := &criadorFalso{}
			resposta := postCadastro(cadastroRouter(novoVerificadorCadastro(), criador, &consultorFalso{}), caso.corpo)

			if resposta.Code != caso.status || !containsErrorCode(resposta.Body.String(), caso.codigo) {
				t.Fatalf("status = %d, corpo = %s; esperado %d %s", resposta.Code, resposta.Body.String(), caso.status, caso.codigo)
			}
			if criador.chamadas != 0 {
				t.Fatal("o criador não deveria ser chamado com corpo inválido")
			}
		})
	}
}

func TestCadastroMapeiaErrosDoCriador(t *testing.T) {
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
			criador := &criadorFalso{err: caso.err}
			resposta := postCadastro(cadastroRouter(novoVerificadorCadastro(), criador, &consultorFalso{}), corpoCPFValidoCadastro)

			if resposta.Code != caso.status || !containsErrorCode(resposta.Body.String(), caso.codigo) {
				t.Fatalf("status = %d, corpo = %s; esperado %d %s", resposta.Code, resposta.Body.String(), caso.status, caso.codigo)
			}
		})
	}
}

func TestCadastroCampoInvalidoDevolveFields(t *testing.T) {
	criador := &criadorFalso{err: fmt.Errorf("%w: cpf", usuarios.ErrCadastroInvalido)}
	resposta := postCadastro(cadastroRouter(novoVerificadorCadastro(), criador, &consultorFalso{}), corpoCPFValidoCadastro)

	if resposta.Code != http.StatusUnprocessableEntity || !strings.Contains(resposta.Body.String(), `"cpf":`) {
		t.Fatalf("status = %d, corpo = %s; esperado 422 com fields.cpf", resposta.Code, resposta.Body.String())
	}
}

func TestCadastroInstituicaoEnviaResponsavel(t *testing.T) {
	corpo := `{
	  "tipo_conta": "CNPJ",
	  "razao_social": "Associação Exemplo",
	  "nome_fantasia": "Rede Exemplo",
	  "cnpj": "11444777000161",
	  "instituicao": {"tipo_instituicao": "ONG", "nome_responsavel": "Maria Silva"},
	  "endereco": {"cep": "30110000", "logradouro": "Rua da Bahia", "numero": "80", "bairro": "Centro", "cidade": "Belo Horizonte", "estado": "MG"}
	}`
	criador := &criadorFalso{}
	postCadastro(cadastroRouter(novoVerificadorCadastro(), criador, &consultorFalso{}), corpo)

	if criador.recebido.Instituicao == nil || criador.recebido.Instituicao.NomeResponsavel != "Maria Silva" {
		t.Fatalf("instituição deveria chegar ao criador sem responsável: %+v", criador.recebido.Instituicao)
	}
}
