package httpapi

import (
	"context"
	"errors"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/feedback"
	"github.com/gin-gonic/gin"
)

type OperacoesFeedback interface {
	Avaliar(context.Context, string, feedback.Avaliacao) (feedback.Resultado, error)
	Denunciar(context.Context, string, feedback.Denuncia) (feedback.Resultado, error)
	Contexto(context.Context, string, feedback.Avaliacao) (feedback.Contexto, error)
}

func RegisterFeedbackRoutes(router *gin.Engine, verifier auth.Verifier, r OperacoesFeedback) {
	if router == nil || verifier == nil || r == nil {
		panic("roteador, verificador e repositório são obrigatórios")
	}
	g := ProtectedRoutes(router, Authenticate(verifier))
	g.POST("/avaliacoes", func(c *gin.Context) {
		u, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		b, ok := lerCorpoJSON(c)
		if !ok {
			return
		}
		var a feedback.Avaliacao
		if e := feedback.Decodificar(b, &a); e != nil {
			erroFeedback(c, e)
			return
		}
		resultado, e := r.Avaliar(c.Request.Context(), u, a)
		if e != nil {
			erroFeedback(c, e)
			return
		}
		c.JSON(200, resultado)
	})
	g.POST("/denuncias", func(c *gin.Context) {
		u, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		b, ok := lerCorpoJSON(c)
		if !ok {
			return
		}
		var d feedback.Denuncia
		if e := feedback.Decodificar(b, &d); e != nil {
			erroFeedback(c, e)
			return
		}
		resultado, e := r.Denunciar(c.Request.Context(), u, d)
		if e != nil {
			erroFeedback(c, e)
			return
		}
		c.JSON(200, resultado)
	})
	contexto := func(doacao bool) gin.HandlerFunc {
		return func(c *gin.Context) {
			u, ok := usuarioDaRequisicao(c)
			if !ok {
				return
			}
			a := feedback.Avaliacao{InstituicaoID: c.Param("id")}
			if doacao {
				a = feedback.Avaliacao{DoacaoID: c.Param("id")}
			}
			resultado, e := r.Contexto(c.Request.Context(), u, a)
			if e != nil {
				erroFeedback(c, e)
				return
			}
			c.JSON(200, resultado)
		}
	}
	g.GET("/doacoes/:id/avaliacao", contexto(true))
	g.GET("/instituicoes/:id/avaliacao", contexto(false))
}
func erroFeedback(c *gin.Context, e error) {
	switch {
	case errors.Is(e, feedback.ErrInvalido):
		WriteError(c, 422, "VALIDATION_ERROR", "Revise o alvo, a nota, o motivo e os campos do formulário (máximo de 2000 caracteres).", nil)
	case errors.Is(e, feedback.ErrNaoEncontrado):
		WriteError(c, 404, "FEEDBACK_TARGET_NOT_FOUND", "Alvo indisponível para esta conta.", nil)
	case errors.Is(e, feedback.ErrProibido):
		WriteError(c, 403, "FORBIDDEN", "Esta conta não pode avaliar ou denunciar este alvo.", nil)
	case errors.Is(e, feedback.ErrConflito):
		WriteError(c, 409, "FEEDBACK_CONFLICT", "Avaliação já registrada ou doação ainda não concluída.", nil)
	default:
		WriteError(c, 500, "INTERNAL_ERROR", "Não foi possível salvar. Tente novamente.", nil)
	}
}
