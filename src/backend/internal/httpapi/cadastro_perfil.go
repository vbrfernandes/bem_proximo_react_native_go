package httpapi

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strings"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/usuarios"
	"github.com/gin-gonic/gin"
)

// CriadorPerfil grava um novo cadastro a partir da identidade autenticada.
type CriadorPerfil interface {
	Criar(ctx context.Context, identidade auth.Identity, cadastro usuarios.Cadastro) error
}

// perfilRequest espelha o corpo de POST /usuarios/perfil (docs/15, seção 6.1).
// Ponteiros distinguem campo ausente de campo vazio.
type perfilRequest struct {
	TipoConta    string           `json:"tipo_conta"`
	NomeCompleto *string          `json:"nome_completo"`
	CPF          *string          `json:"cpf"`
	RazaoSocial  *string          `json:"razao_social"`
	NomeFantasia *string          `json:"nome_fantasia"`
	CNPJ         *string          `json:"cnpj"`
	Telefone     *string          `json:"telefone"`
	Instituicao  *instituicaoJSON `json:"instituicao"`
	Endereco     *enderecoRequest `json:"endereco"`
}

type instituicaoJSON struct {
	TipoInstituicao string `json:"tipo_instituicao"`
}

type enderecoRequest struct {
	CEP         string  `json:"cep"`
	Logradouro  string  `json:"logradouro"`
	Numero      string  `json:"numero"`
	Bairro      string  `json:"bairro"`
	Cidade      string  `json:"cidade"`
	Estado      string  `json:"estado"`
	Complemento *string `json:"complemento"`
}

// RegisterCadastroPerfilRoute registra POST /usuarios/perfil atrás da autenticação.
func RegisterCadastroPerfilRoute(
	router *gin.Engine,
	verificador auth.Verifier,
	criador CriadorPerfil,
	consultor ConsultorPerfil,
) {
	if router == nil || verificador == nil || criador == nil || consultor == nil {
		panic("roteador, verificador, criador e consultor de perfil são obrigatórios")
	}

	ProtectedRoutes(router, Authenticate(verificador)).POST("/usuarios/perfil", criarPerfil(criador, consultor))
}

func criarPerfil(criador CriadorPerfil, consultor ConsultorPerfil) gin.HandlerFunc {
	return func(c *gin.Context) {
		identidade, ok := auth.IdentityFromContext(c.Request.Context())
		if !ok {
			WriteError(c, http.StatusUnauthorized, "UNAUTHENTICATED", "Sessão ausente ou inválida.", nil)
			return
		}

		corpo, err := io.ReadAll(c.Request.Body)
		if err != nil {
			WriteError(c, http.StatusBadRequest, "BAD_REQUEST", "Corpo da requisição inválido.", nil)
			return
		}

		requisicao, err := decodificarPerfil(corpo)
		if err != nil {
			respostaErroDecodificacao(c, err)
			return
		}

		if err := criador.Criar(c.Request.Context(), identidade, paraCadastro(requisicao)); err != nil {
			respostaErroCadastro(c, err)
			return
		}

		// A resposta usa o mesmo serviço de consulta do GET /usuarios/me.
		resultado, err := consultor.ConsultarPerfil(c.Request.Context(), identidade.UserID)
		if err != nil {
			WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Erro interno do servidor.", nil)
			return
		}

		c.JSON(http.StatusCreated, resultado)
	}
}

// decodificarPerfil rejeita corpo que não seja objeto JSON (400) e campos não previstos (422).
func decodificarPerfil(corpo []byte) (perfilRequest, error) {
	var requisicao perfilRequest
	decodificador := json.NewDecoder(bytes.NewReader(corpo))
	decodificador.DisallowUnknownFields()

	if err := decodificador.Decode(&requisicao); err != nil {
		return perfilRequest{}, err
	}
	if decodificador.More() {
		return perfilRequest{}, errCorpoExtra
	}
	return requisicao, nil
}

var errCorpoExtra = errors.New("corpo com conteúdo após o objeto")

func respostaErroDecodificacao(c *gin.Context, err error) {
	if strings.HasPrefix(err.Error(), "json: unknown field") {
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Dados inválidos.", nil)
		return
	}
	WriteError(c, http.StatusBadRequest, "BAD_REQUEST", "JSON inválido ou corpo que não é objeto.", nil)
}

func paraCadastro(r perfilRequest) usuarios.Cadastro {
	cadastro := usuarios.Cadastro{
		TipoConta: usuarios.TipoConta(r.TipoConta),
		Telefone:  r.Telefone,
	}

	if r.NomeCompleto != nil || r.CPF != nil {
		cadastro.DadosCPF = &usuarios.DadosCPF{
			NomeCompleto: valorOuVazio(r.NomeCompleto),
			CPF:          valorOuVazio(r.CPF),
		}
	}

	if r.RazaoSocial != nil || r.NomeFantasia != nil || r.CNPJ != nil {
		cadastro.DadosCNPJ = &usuarios.DadosCNPJ{
			RazaoSocial:  valorOuVazio(r.RazaoSocial),
			NomeFantasia: valorOuVazio(r.NomeFantasia),
			CNPJ:         valorOuVazio(r.CNPJ),
		}
	}

	if r.Instituicao != nil {
		// O contrato ainda não define o responsável da instituição; o repositório
		// exige esse campo, então o cadastro institucional fica bloqueado até a definição.
		cadastro.Instituicao = &usuarios.Instituicao{TipoInstituicao: r.Instituicao.TipoInstituicao}
	}

	if r.Endereco != nil {
		cadastro.Endereco = usuarios.Endereco{
			CEP:         r.Endereco.CEP,
			Logradouro:  r.Endereco.Logradouro,
			Numero:      r.Endereco.Numero,
			Complemento: r.Endereco.Complemento,
			Bairro:      r.Endereco.Bairro,
			Cidade:      r.Endereco.Cidade,
			Estado:      r.Endereco.Estado,
		}
	}

	return cadastro
}

func valorOuVazio(valor *string) string {
	if valor == nil {
		return ""
	}
	return *valor
}

func respostaErroCadastro(c *gin.Context, err error) {
	switch {
	case errors.Is(err, usuarios.ErrIdentidadeInvalida), errors.Is(err, usuarios.ErrIdentidadeSemAuth):
		WriteError(c, http.StatusUnauthorized, "UNAUTHENTICATED", "Sessão ausente ou inválida.", nil)
	case errors.Is(err, usuarios.ErrPerfilJaExiste):
		WriteError(c, http.StatusConflict, "PROFILE_ALREADY_EXISTS", "Perfil já cadastrado.", nil)
	case errors.Is(err, usuarios.ErrDocumentoJaExiste):
		WriteError(c, http.StatusConflict, "DOCUMENT_ALREADY_EXISTS", "Documento já cadastrado.", nil)
	case errors.Is(err, usuarios.ErrEmailJaExiste):
		// Código novo: o contrato não define código para e-mail duplicado.
		WriteError(c, http.StatusConflict, "EMAIL_ALREADY_EXISTS", "E-mail já cadastrado.", nil)
	case errors.Is(err, usuarios.ErrCadastroInvalido):
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Dados inválidos.", campoInvalido(err))
	default:
		WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Erro interno do servidor.", nil)
	}
}

// campoInvalido extrai o nome do campo de erros no formato "dados de cadastro inválidos: campo".
// Erros de banco não trazem um campo identificável e não geram fields.
func campoInvalido(err error) map[string]string {
	prefixo := usuarios.ErrCadastroInvalido.Error() + ": "
	mensagem := err.Error()
	if !strings.HasPrefix(mensagem, prefixo) {
		return nil
	}
	campo := strings.TrimPrefix(mensagem, prefixo)
	if campo == "" || strings.ContainsAny(campo, " :") {
		return nil
	}
	return map[string]string{campo: "Valor inválido."}
}
