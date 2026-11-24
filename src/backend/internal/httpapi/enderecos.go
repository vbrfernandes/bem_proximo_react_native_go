package httpapi

import (
	"context"
	"errors"
	"fmt"
	"io"
	"mime"
	"net/http"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/enderecos"
	"github.com/gin-gonic/gin"
)

// ServicoEnderecos reúne as operações de /usuarios/me/enderecos (#227).
type ServicoEnderecos interface {
	Listar(ctx context.Context, usuarioID string) ([]enderecos.Endereco, error)
	Criar(ctx context.Context, usuarioID string, corpo []byte) (enderecos.Endereco, error)
	Atualizar(ctx context.Context, usuarioID, enderecoID string, corpo []byte) (enderecos.Endereco, error)
	DefinirPrincipal(ctx context.Context, usuarioID, enderecoID string) (enderecos.Endereco, error)
}

// listaEnderecosResposta é o corpo de GET /usuarios/me/enderecos.
type listaEnderecosResposta struct {
	Enderecos []enderecos.Endereco `json:"enderecos"`
}

const limiteCorpoEndereco = 16 * 1024

// RegisterEnderecosRoutes registra as rotas de endereços do usuário logado.
// O usuário vem sempre do token; o {id} da rota só identifica o endereço.
func RegisterEnderecosRoutes(
	router *gin.Engine,
	verificador auth.Verifier,
	servico ServicoEnderecos,
) {
	if router == nil || verificador == nil || servico == nil {
		panic("roteador, verificador e serviço de endereços são obrigatórios")
	}

	protegidas := ProtectedRoutes(router, Authenticate(verificador))
	protegidas.GET("/usuarios/me/enderecos", listarEnderecos(servico))
	protegidas.POST("/usuarios/me/enderecos", criarEndereco(servico))
	protegidas.PATCH("/usuarios/me/enderecos/:id", atualizarEndereco(servico))
	protegidas.PUT("/usuarios/me/enderecos/:id/principal", definirEnderecoPrincipal(servico))
}

// usuarioDaRequisicao devolve o usuário do token e recusa query string.
func usuarioDaRequisicao(c *gin.Context) (string, bool) {
	identidade, ok := auth.IdentityFromContext(c.Request.Context())
	if !ok || identidade.UserID == "" {
		WriteError(c, http.StatusUnauthorized, "UNAUTHENTICATED", "Sessão ausente ou inválida.", nil)
		return "", false
	}
	if c.Request.URL.RawQuery != "" {
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR",
			"Parâmetros de consulta não são permitidos.", nil)
		return "", false
	}
	return identidade.UserID, true
}

// lerCorpoJSON exige Content-Type JSON e limita o tamanho do corpo.
func lerCorpoJSON(c *gin.Context) ([]byte, bool) {
	tipo, _, err := mime.ParseMediaType(c.GetHeader("Content-Type"))
	if err != nil || tipo != "application/json" {
		WriteError(c, http.StatusBadRequest, "BAD_REQUEST", "Content-Type deve ser application/json.", nil)
		return nil, false
	}
	if c.Request.Body == nil {
		WriteError(c, http.StatusBadRequest, "BAD_REQUEST", "Corpo JSON inválido.", nil)
		return nil, false
	}
	corpo, err := io.ReadAll(io.LimitReader(c.Request.Body, limiteCorpoEndereco+1))
	if err != nil || len(corpo) > limiteCorpoEndereco {
		WriteError(c, http.StatusBadRequest, "BAD_REQUEST", "Corpo da requisição inválido ou muito grande.", nil)
		return nil, false
	}
	return corpo, true
}

func listarEnderecos(servico ServicoEnderecos) gin.HandlerFunc {
	return func(c *gin.Context) {
		usuarioID, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		lista, err := servico.Listar(c.Request.Context(), usuarioID)
		if err != nil {
			respostaErroEndereco(c, err)
			return
		}
		c.JSON(http.StatusOK, listaEnderecosResposta{Enderecos: lista})
	}
}

func criarEndereco(servico ServicoEnderecos) gin.HandlerFunc {
	return func(c *gin.Context) {
		usuarioID, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		corpo, ok := lerCorpoJSON(c)
		if !ok {
			return
		}
		endereco, err := servico.Criar(c.Request.Context(), usuarioID, corpo)
		if err != nil {
			respostaErroEndereco(c, err)
			return
		}
		c.JSON(http.StatusCreated, endereco)
	}
}

func atualizarEndereco(servico ServicoEnderecos) gin.HandlerFunc {
	return func(c *gin.Context) {
		usuarioID, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		corpo, ok := lerCorpoJSON(c)
		if !ok {
			return
		}
		endereco, err := servico.Atualizar(c.Request.Context(), usuarioID, c.Param("id"), corpo)
		if err != nil {
			respostaErroEndereco(c, err)
			return
		}
		c.JSON(http.StatusOK, endereco)
	}
}

func definirEnderecoPrincipal(servico ServicoEnderecos) gin.HandlerFunc {
	return func(c *gin.Context) {
		usuarioID, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		endereco, err := servico.DefinirPrincipal(c.Request.Context(), usuarioID, c.Param("id"))
		if err != nil {
			respostaErroEndereco(c, err)
			return
		}
		c.JSON(http.StatusOK, endereco)
	}
}

func respostaErroEndereco(c *gin.Context, err error) {
	var erroCampos *enderecos.ErroValidacao

	switch {
	case errors.As(err, &erroCampos):
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Dados inválidos.", erroCampos.Campos)
	case errors.Is(err, enderecos.ErrJSONInvalido):
		WriteError(c, http.StatusBadRequest, "BAD_REQUEST", "Corpo JSON inválido.", nil)
	case errors.Is(err, enderecos.ErrDadosInvalidos):
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Dados inválidos.", nil)
	case errors.Is(err, enderecos.ErrPerfilNaoEncontrado):
		WriteError(c, http.StatusNotFound, "PROFILE_NOT_FOUND", "Perfil ainda não cadastrado.", nil)
	case errors.Is(err, enderecos.ErrContaExcluida):
		WriteError(c, http.StatusForbidden, "FORBIDDEN", "Operação não permitida para esta conta.", nil)
	case errors.Is(err, enderecos.ErrEnderecoNaoEncontrado):
		// Endereço de outra pessoa cai aqui também: a API não revela que ele existe.
		WriteError(c, http.StatusNotFound, "ADDRESS_NOT_FOUND", "Endereço não encontrado.", nil)
	case errors.Is(err, enderecos.ErrLimiteEnderecos):
		WriteError(c, http.StatusConflict, "ADDRESS_LIMIT_REACHED",
			fmt.Sprintf("Limite de %d endereços atingido.", enderecos.LimiteEnderecosPorUsuario), nil)
	default:
		WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Erro interno do servidor.", nil)
	}
}
