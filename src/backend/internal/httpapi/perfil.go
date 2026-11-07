package httpapi

import (
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/usuarios"
	"github.com/gin-gonic/gin"
)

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

// RegisterPerfilRoutes registra POST /usuarios/perfil e GET /usuarios/me atrás da autenticação.
func RegisterPerfilRoutes(router *gin.Engine, verifier auth.Verifier, cadastro usuarios.Repositorio) {
	protegidas := ProtectedRoutes(router, Authenticate(verifier))
	protegidas.POST("/usuarios/perfil", criarPerfil(cadastro))
	protegidas.GET("/usuarios/me", obterPerfil(cadastro))
}

func criarPerfil(cadastro usuarios.Repositorio) gin.HandlerFunc {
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

		if err := cadastro.Criar(c.Request.Context(), identidade, paraCadastro(requisicao)); err != nil {
			respostaErroCadastro(c, err)
			return
		}

		// A resposta vem do banco, para trazer os timestamps e o status gravados.
		perfil, err := cadastro.BuscarPerfil(c.Request.Context(), identidade.UserID)
		if err != nil {
			WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Erro interno do servidor.", nil)
			return
		}

		c.JSON(http.StatusCreated, paraPerfilResposta(perfil))
	}
}

// obterPerfil implementa GET /usuarios/me, usado na retomada de um cadastro interrompido.
func obterPerfil(cadastro usuarios.Repositorio) gin.HandlerFunc {
	return func(c *gin.Context) {
		identidade, ok := auth.IdentityFromContext(c.Request.Context())
		if !ok {
			WriteError(c, http.StatusUnauthorized, "UNAUTHENTICATED", "Sessão ausente ou inválida.", nil)
			return
		}

		perfil, err := cadastro.BuscarPerfil(c.Request.Context(), identidade.UserID)
		if errors.Is(err, usuarios.ErrPerfilNaoEncontrado) {
			WriteError(c, http.StatusNotFound, "PROFILE_NOT_FOUND", "Perfil ainda não cadastrado.", nil)
			return
		}
		if err != nil {
			WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Erro interno do servidor.", nil)
			return
		}

		c.JSON(http.StatusOK, paraPerfilResposta(perfil))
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

// perfilResposta é o perfil canônico do contrato (docs/15, seção 5).
type perfilResposta struct {
	ID           string             `json:"id"`
	Email        string             `json:"email"`
	Telefone     *string            `json:"telefone"`
	Status       string             `json:"status"`
	CriadoEm     string             `json:"criado_em"`
	AtualizadoEm string             `json:"atualizado_em"`
	ExcluidoEm   *string            `json:"excluido_em"`
	Endereco     enderecoResposta   `json:"endereco"`
	TipoConta    string             `json:"tipo_conta"`
	DadosCPF     *dadosCPFResposta  `json:"dados_cpf"`
	DadosCNPJ    *dadosCNPJResposta `json:"dados_cnpj"`
	Instituicao  *instituicaoJSON   `json:"instituicao"`
}

type enderecoResposta struct {
	CEP         string  `json:"cep"`
	Logradouro  string  `json:"logradouro"`
	Numero      string  `json:"numero"`
	Bairro      string  `json:"bairro"`
	Cidade      string  `json:"cidade"`
	Estado      string  `json:"estado"`
	Complemento *string `json:"complemento,omitempty"`
}

type dadosCPFResposta struct {
	NomeCompleto string `json:"nome_completo"`
	CPF          string `json:"cpf"`
}

type dadosCNPJResposta struct {
	RazaoSocial  string `json:"razao_social"`
	NomeFantasia string `json:"nome_fantasia"`
	CNPJ         string `json:"cnpj"`
}

func paraPerfilResposta(p usuarios.Perfil) perfilResposta {
	resposta := perfilResposta{
		ID:           p.ID,
		Email:        p.Email,
		Telefone:     p.Telefone,
		Status:       p.Status,
		CriadoEm:     formatarInstante(p.CriadoEm),
		AtualizadoEm: formatarInstante(p.AtualizadoEm),
		Endereco: enderecoResposta{
			CEP:         p.Endereco.CEP,
			Logradouro:  p.Endereco.Logradouro,
			Numero:      p.Endereco.Numero,
			Bairro:      p.Endereco.Bairro,
			Cidade:      p.Endereco.Cidade,
			Estado:      p.Endereco.Estado,
			Complemento: p.Endereco.Complemento,
		},
		TipoConta: string(p.TipoConta),
	}

	if p.ExcluidoEm != nil {
		excluido := formatarInstante(*p.ExcluidoEm)
		resposta.ExcluidoEm = &excluido
	}

	if p.DadosCPF != nil {
		resposta.DadosCPF = &dadosCPFResposta{NomeCompleto: p.DadosCPF.NomeCompleto, CPF: p.DadosCPF.CPF}
	}

	if p.DadosCNPJ != nil {
		resposta.DadosCNPJ = &dadosCNPJResposta{
			RazaoSocial:  p.DadosCNPJ.RazaoSocial,
			NomeFantasia: p.DadosCNPJ.NomeFantasia,
			CNPJ:         p.DadosCNPJ.CNPJ,
		}
	}

	if p.Instituicao != nil {
		resposta.Instituicao = &instituicaoJSON{TipoInstituicao: p.Instituicao.TipoInstituicao}
	}

	return resposta
}

// formatarInstante usa ISO 8601 em UTC, como o contrato pede.
func formatarInstante(instante time.Time) string {
	return instante.UTC().Format(time.RFC3339)
}
