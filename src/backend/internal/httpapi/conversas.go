package httpapi

import (
	"context"
	"errors"
	"net/http"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/conversas"
	"github.com/gin-gonic/gin"
)

// ServicoConversas reúne as rotas de conversas e mensagens (#224).
type ServicoConversas interface {
	Listar(ctx context.Context, usuarioID string) ([]conversas.Conversa, error)
	Buscar(ctx context.Context, usuarioID, conversaID string) (conversas.Conversa, error)
	Abrir(ctx context.Context, usuarioID string, corpo []byte) (conversas.Conversa, bool, error)
	ListarMensagens(ctx context.Context, usuarioID, conversaID string) ([]conversas.Mensagem, error)
	Enviar(ctx context.Context, usuarioID, conversaID string, corpo []byte) (conversas.Mensagem, bool, error)
	MarcarComoLidas(ctx context.Context, usuarioID, conversaID string) error
}

type listaConversasResposta struct {
	Conversas []conversas.Conversa `json:"conversas"`
}

type listaMensagensResposta struct {
	Mensagens []conversas.Mensagem `json:"mensagens"`
}

// RegisterConversasRoutes registra as rotas de conversas do usuário logado.
// O usuário vem sempre do token; conversa de outras pessoas responde 404.
func RegisterConversasRoutes(
	router *gin.Engine,
	verificador auth.Verifier,
	servico ServicoConversas,
) {
	if router == nil || verificador == nil || servico == nil {
		panic("roteador, verificador e serviço de conversas são obrigatórios")
	}

	protegidas := ProtectedRoutes(router, Authenticate(verificador))
	protegidas.GET("/conversas", listarConversas(servico))
	protegidas.POST("/conversas", abrirConversa(servico))
	protegidas.GET("/conversas/:id", buscarConversa(servico))
	protegidas.GET("/conversas/:id/mensagens", listarMensagens(servico))
	protegidas.POST("/conversas/:id/mensagens", enviarMensagem(servico))
	protegidas.POST("/conversas/:id/leitura", marcarComoLidas(servico))
}

func listarConversas(servico ServicoConversas) gin.HandlerFunc {
	return func(c *gin.Context) {
		usuarioID, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		lista, err := servico.Listar(c.Request.Context(), usuarioID)
		if err != nil {
			respostaErroConversa(c, err)
			return
		}
		c.JSON(http.StatusOK, listaConversasResposta{Conversas: lista})
	}
}

func buscarConversa(servico ServicoConversas) gin.HandlerFunc {
	return func(c *gin.Context) {
		usuarioID, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		conversa, err := servico.Buscar(c.Request.Context(), usuarioID, c.Param("id"))
		if err != nil {
			respostaErroConversa(c, err)
			return
		}
		c.JSON(http.StatusOK, conversa)
	}
}

func abrirConversa(servico ServicoConversas) gin.HandlerFunc {
	return func(c *gin.Context) {
		usuarioID, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		corpo, ok := lerCorpoJSON(c)
		if !ok {
			return
		}
		conversa, criada, err := servico.Abrir(c.Request.Context(), usuarioID, corpo)
		if err != nil {
			respostaErroConversa(c, err)
			return
		}
		status := http.StatusOK
		if criada {
			status = http.StatusCreated
		}
		c.JSON(status, conversa)
	}
}

func listarMensagens(servico ServicoConversas) gin.HandlerFunc {
	return func(c *gin.Context) {
		usuarioID, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		lista, err := servico.ListarMensagens(c.Request.Context(), usuarioID, c.Param("id"))
		if err != nil {
			respostaErroConversa(c, err)
			return
		}
		c.JSON(http.StatusOK, listaMensagensResposta{Mensagens: lista})
	}
}

func enviarMensagem(servico ServicoConversas) gin.HandlerFunc {
	return func(c *gin.Context) {
		usuarioID, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		corpo, ok := lerCorpoJSON(c)
		if !ok {
			return
		}
		mensagem, criada, err := servico.Enviar(c.Request.Context(), usuarioID, c.Param("id"), corpo)
		if err != nil {
			respostaErroConversa(c, err)
			return
		}
		// Mesma mensagem reenviada: devolve a já gravada, sem duplicar.
		status := http.StatusCreated
		if !criada {
			status = http.StatusOK
		}
		c.JSON(status, mensagem)
	}
}

func marcarComoLidas(servico ServicoConversas) gin.HandlerFunc {
	return func(c *gin.Context) {
		usuarioID, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		if err := servico.MarcarComoLidas(c.Request.Context(), usuarioID, c.Param("id")); err != nil {
			respostaErroConversa(c, err)
			return
		}
		c.Status(http.StatusNoContent)
	}
}

func respostaErroConversa(c *gin.Context, err error) {
	var erroCampos *conversas.ErroValidacao

	switch {
	case errors.As(err, &erroCampos):
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Dados inválidos.", erroCampos.Campos)
	case errors.Is(err, conversas.ErrJSONInvalido):
		WriteError(c, http.StatusBadRequest, "BAD_REQUEST", "Corpo JSON inválido.", nil)
	case errors.Is(err, conversas.ErrDadosInvalidos):
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Dados inválidos.", nil)
	case errors.Is(err, conversas.ErrPerfilNaoEncontrado):
		WriteError(c, http.StatusNotFound, "PROFILE_NOT_FOUND", "Perfil ainda não cadastrado.", nil)
	case errors.Is(err, conversas.ErrContaInativa):
		WriteError(c, http.StatusForbidden, "FORBIDDEN", "Operação não permitida para esta conta.", nil)
	case errors.Is(err, conversas.ErrConversaNaoEncontrada):
		// Conversa de outras pessoas cai aqui: a API não revela que ela existe.
		WriteError(c, http.StatusNotFound, "CONVERSATION_NOT_FOUND", "Conversa não encontrada.", nil)
	case errors.Is(err, conversas.ErrPublicacaoNaoEncontrada):
		WriteError(c, http.StatusNotFound, "PUBLICATION_NOT_FOUND", "Publicação não encontrada ou encerrada.", nil)
	case errors.Is(err, conversas.ErrIDEmUso):
		WriteError(c, http.StatusConflict, "MESSAGE_ID_CONFLICT",
			"Este id já foi usado. Gere um novo id e tente de novo.", nil)
	default:
		WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Erro interno do servidor.", nil)
	}
}
