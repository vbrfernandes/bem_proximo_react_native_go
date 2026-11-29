package httpapi

import (
	"errors"
	"net/http"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/doacoes"
	"github.com/gin-gonic/gin"
)

func RegisterDoacoesRoutes(router *gin.Engine, verificador auth.Verifier, r *doacoes.Repositorio) {
	if router == nil || verificador == nil || r == nil {
		panic("roteador, verificador e repositório são obrigatórios")
	}
	g := ProtectedRoutes(router, Authenticate(verificador))
	g.GET("/conversas/:id/doacao-contexto", func(c *gin.Context) {
		u, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		d, e := r.Contexto(c.Request.Context(), u, c.Param("id"))
		if e != nil {
			erroDoacao(c, e)
			return
		}
		c.JSON(http.StatusOK, d)
	})
	g.GET("/doacoes", func(c *gin.Context) {
		u, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		d, e := r.Listar(c.Request.Context(), u)
		if e != nil {
			erroDoacao(c, e)
			return
		}
		c.JSON(http.StatusOK, gin.H{"doacoes": d})
	})
	g.GET("/doacoes/:id", func(c *gin.Context) {
		u, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		d, e := r.Buscar(c.Request.Context(), u, c.Param("id"))
		if e != nil {
			erroDoacao(c, e)
			return
		}
		c.JSON(http.StatusOK, d)
	})
	g.POST("/doacoes", func(c *gin.Context) {
		u, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		b, ok := lerCorpoJSON(c)
		if !ok {
			return
		}
		var n doacoes.Inicio
		if e := doacoes.Decodificar(b, &n); e != nil {
			erroDoacao(c, e)
			return
		}
		d, e := r.Iniciar(c.Request.Context(), u, n)
		if e != nil {
			erroDoacao(c, e)
			return
		}
		c.JSON(http.StatusOK, d)
	})
	g.PUT("/doacoes/:id", func(c *gin.Context) {
		u, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		b, ok := lerCorpoJSON(c)
		if !ok {
			return
		}
		var a doacoes.Alteracao
		if e := doacoes.Decodificar(b, &a); e != nil {
			erroDoacao(c, e)
			return
		}
		d, e := r.Alterar(c.Request.Context(), u, c.Param("id"), a)
		if e != nil {
			erroDoacao(c, e)
			return
		}
		c.JSON(http.StatusOK, d)
	})
}
func erroDoacao(c *gin.Context, e error) {
	switch {
	case errors.Is(e, doacoes.ErrNaoEncontrada):
		WriteError(c, 404, "DONATION_NOT_FOUND", "Doação ou conversa não encontrada.", nil)
	case errors.Is(e, doacoes.ErrInvalido):
		WriteError(c, 422, "VALIDATION_ERROR", "Revise os itens, quantidades, forma de entrega e data.", nil)
	case errors.Is(e, doacoes.ErrConflito):
		WriteError(c, 409, "DONATION_CONFLICT", "A situação ou disponibilidade mudou. Recarregue a doação.", nil)
	case errors.Is(e, doacoes.ErrConta):
		WriteError(c, 403, "FORBIDDEN", "Conta indisponível para esta operação.", nil)
	default:
		WriteError(c, 500, "INTERNAL_ERROR", "Não foi possível concluir a operação.", nil)
	}
}
