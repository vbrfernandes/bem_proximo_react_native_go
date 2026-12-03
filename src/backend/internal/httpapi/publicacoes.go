package httpapi

import (
	"context"
	"errors"
	"io"
	"log"
	"net"
	"net/http"
	"strings"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgconn"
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

		inicio := time.Now()

		publicacao, criada, err := servico.Criar(
			c.Request.Context(),
			usuarioID,
			corpo,
		)

		if err != nil {
			duracao := time.Since(inicio)

			respostaErroPublicacao(c, err)

			if c.Writer.Status() == http.StatusInternalServerError {
				registrarFalhaCriacaoPublicacao(c, err, duracao)
			}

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
func registrarFalhaCriacaoPublicacao(
	c *gin.Context,
	err error,
	duracao time.Duration,
) {
	motivo := "unexpected_error"
	etapa := "servico_criar"
	sqlstate := "-"

	switch {
	case strings.HasPrefix(err.Error(), "iniciar transação:"):
		etapa = "iniciar_transacao"

	case strings.HasPrefix(err.Error(), "verificar conta:"):
		etapa = "verificar_conta"

	case strings.HasPrefix(err.Error(), "gravar publicação:"):
		etapa = "gravar_publicacao"

	case strings.HasPrefix(err.Error(), "conferir endereço:"):
		etapa = "conferir_endereco"

	case strings.HasPrefix(err.Error(), "vincular endereço:"):
		etapa = "vincular_endereco"

	case strings.HasPrefix(err.Error(), "gravar CAMPANHA:"):
		etapa = "gravar_campanha"

	case strings.HasPrefix(err.Error(), "gravar OFERTA:"):
		etapa = "gravar_oferta"

	case strings.HasPrefix(err.Error(), "gravar NECESSIDADE:"):
		etapa = "gravar_necessidade"

	case strings.HasPrefix(err.Error(), "conferir categoria:"):
		etapa = "conferir_categoria"

	case strings.HasPrefix(err.Error(), "gravar item:"):
		etapa = "gravar_item"

	case strings.HasPrefix(err.Error(), "consultar item:"):
		etapa = "consultar_item"

	case strings.HasPrefix(err.Error(), "gravar item da publicação:"):
		etapa = "vincular_item"

	case strings.HasPrefix(err.Error(), "consultar publicação existente:"):
		etapa = "consultar_publicacao_existente"

	case strings.HasPrefix(err.Error(), "consultar publicação:"):
		etapa = "consultar_publicacao"

	case strings.HasPrefix(err.Error(), "consultar itens:"):
		etapa = "consultar_itens"

	case strings.HasPrefix(err.Error(), "ler item:"):
		etapa = "ler_item"

	case strings.HasPrefix(err.Error(), "percorrer itens:"):
		etapa = "percorrer_itens"

	case strings.HasPrefix(err.Error(), "confirmar publicação:"):
		etapa = "confirmar_transacao"
	}

	var erroPostgres *pgconn.PgError
	var erroRede net.Error

	switch {
	case errors.Is(err, context.Canceled):
		motivo = "context_canceled"

	case errors.Is(err, context.DeadlineExceeded):
		motivo = "timeout"

	case errors.As(err, &erroPostgres):
		motivo = "postgres_error"
		sqlstate = erroPostgres.Code

	case errors.As(err, &erroRede) && erroRede.Timeout():
		motivo = "network_timeout"

	case errors.Is(err, io.EOF),
		errors.Is(err, io.ErrUnexpectedEOF):
		motivo = "unexpected_eof"

	case errors.As(err, &erroRede):
		motivo = "network_error"
	}

	log.Printf(
		"[PUBLICACOES] falha na criacao | metodo=%s | rota=%s | duracao=%s | etapa=%s | motivo=%s | sqlstate=%s",
		c.Request.Method,
		c.FullPath(),
		duracao,
		etapa,
		motivo,
		sqlstate,
	)
}
