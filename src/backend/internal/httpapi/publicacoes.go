package httpapi

import (
	"context"
	"errors"
	"net/http"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/gin-gonic/gin"
)

// ServicoPublicacoes reúne a criação de publicações e o catálogo (#222).
type ServicoPublicacoes interface {
	ListarCategorias(ctx context.Context) ([]publicacoes.Categoria, error)
	Criar(ctx context.Context, usuarioID string, corpo []byte) (publicacoes.Publicacao, bool, error)
}

type listaCategoriasResposta struct {
	Categorias []publicacoes.Categoria `json:"categorias"`
}

// RegisterPublicacoesRoutes registra GET /categorias e POST /publicacoes.
// A consulta pública das publicações fica em /oportunidades (#221).
func RegisterPublicacoesRoutes(
	router *gin.Engine,
	verificador auth.Verifier,
	servico ServicoPublicacoes,
) {
	if router == nil || verificador == nil || servico == nil {
		panic("roteador, verificador e serviço de publicações são obrigatórios")
	}

	protegidas := ProtectedRoutes(router, Authenticate(verificador))
	protegidas.GET("/categorias", listarCategorias(servico))
	protegidas.POST("/publicacoes", criarPublicacao(servico))
}

func listarCategorias(servico ServicoPublicacoes) gin.HandlerFunc {
	return func(c *gin.Context) {
		if _, ok := usuarioDaRequisicao(c); !ok {
			return
		}
		lista, err := servico.ListarCategorias(c.Request.Context())
		if err != nil {
			respostaErroPublicacao(c, err)
			return
		}
		c.JSON(http.StatusOK, listaCategoriasResposta{Categorias: lista})
	}
}

func criarPublicacao(servico ServicoPublicacoes) gin.HandlerFunc {
	return func(c *gin.Context) {
		usuarioID, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		corpo, ok := lerCorpoJSON(c)
		if !ok {
			return
		}
		publicacao, criada, err := servico.Criar(c.Request.Context(), usuarioID, corpo)
		if err != nil {
			respostaErroPublicacao(c, err)
			return
		}
		// Mesmo id enviado de novo: devolve o que já existe, sem duplicar.
		status := http.StatusCreated
		if !criada {
			status = http.StatusOK
		}
		c.JSON(status, publicacao)
	}
}

func respostaErroPublicacao(c *gin.Context, err error) {
	var erroCampos *publicacoes.ErroValidacao

	switch {
	case errors.As(err, &erroCampos):
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Dados inválidos.", erroCampos.Campos)
	case errors.Is(err, publicacoes.ErrJSONInvalido):
		WriteError(c, http.StatusBadRequest, "BAD_REQUEST", "Corpo JSON inválido.", nil)
	case errors.Is(err, publicacoes.ErrDadosInvalidos):
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Dados inválidos.", nil)
	case errors.Is(err, publicacoes.ErrPerfilNaoEncontrado):
		WriteError(c, http.StatusNotFound, "PROFILE_NOT_FOUND", "Perfil ainda não cadastrado.", nil)
	case errors.Is(err, publicacoes.ErrContaInativa):
		WriteError(c, http.StatusForbidden, "FORBIDDEN", "Operação não permitida para esta conta.", nil)
	case errors.Is(err, publicacoes.ErrIDEmUso):
		WriteError(c, http.StatusConflict, "PUBLICATION_ID_CONFLICT",
			"Este id já foi usado. Gere um novo id e tente de novo.", nil)
	default:
		WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Erro interno do servidor.", nil)
	}
}
