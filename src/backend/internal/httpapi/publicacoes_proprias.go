package httpapi

import (
	"context"
	"errors"
	"net/http"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/gin-gonic/gin"
)

type ConsultaPublicacoesProprias interface {
	ListarProprias(ctx context.Context, usuarioID string) ([]publicacoes.ResumoProprio, error)
	DetalharPropria(ctx context.Context, usuarioID, id string) (publicacoes.DetalheProprio, error)
	AtualizarPropria(ctx context.Context, usuarioID, id string, corpo []byte) (publicacoes.Publicacao, error)
	CancelarPropria(ctx context.Context, usuarioID, id string, motivos ...*string) (publicacoes.Publicacao, error)
}

// RegisterPublicacoesPropriasRoutes registra a consulta privada da #223.
func RegisterPublicacoesPropriasRoutes(router *gin.Engine, verifier auth.Verifier, consulta ConsultaPublicacoesProprias) {
	if router == nil || verifier == nil || consulta == nil {
		panic("roteador, verificador e consulta são obrigatórios")
	}
	protegidas := ProtectedRoutes(router, Authenticate(verifier))
	protegidas.GET("/usuarios/me/publicacoes", func(c *gin.Context) {
		usuarioID, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		if c.Request.URL.RawQuery != "" {
			WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Parâmetros de consulta não permitidos.", nil)
			return
		}
		lista, err := consulta.ListarProprias(c.Request.Context(), usuarioID)
		if err != nil {
			respostaErroPublicacao(c, err)
			return
		}
		c.JSON(http.StatusOK, gin.H{"publicacoes": lista})
	})

	protegidas.GET("/usuarios/me/publicacoes/:id", operarPublicacaoPropria(consulta, "buscar"))
	protegidas.PUT("/usuarios/me/publicacoes/:id", operarPublicacaoPropria(consulta, "atualizar"))
	protegidas.POST("/usuarios/me/publicacoes/:id/cancelamento", operarPublicacaoPropria(consulta, "cancelar"))
}

func operarPublicacaoPropria(consulta ConsultaPublicacoesProprias, operacao string) gin.HandlerFunc {
	return func(c *gin.Context) {
		usuarioID, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		if c.Request.URL.RawQuery != "" {
			WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Parâmetros de consulta não permitidos.", nil)
			return
		}
		ctx, id := c.Request.Context(), c.Param("id")
		var pub any
		var err error
		switch operacao {
		case "buscar":
			pub, err = consulta.DetalharPropria(ctx, usuarioID, id)
		case "atualizar":
			corpo, ok := lerCorpoJSON(c)
			if !ok {
				return
			}
			pub, err = consulta.AtualizarPropria(ctx, usuarioID, id, corpo)
		case "cancelar":
			var motivo *string
			if c.Request.ContentLength != 0 {
				corpo, ok := lerCorpoJSON(c)
				if !ok { return }
				motivo, err = publicacoes.DecodificarCancelamento(corpo)
				if err != nil { respostaErroPublicacao(c,err); return }
			}
			pub, err = consulta.CancelarPropria(ctx, usuarioID, id, motivo)
		}
		switch {
		case errors.Is(err, publicacoes.ErrPublicacaoPropriaNaoEncontrada):
			WriteError(c, http.StatusNotFound, "PUBLICATION_NOT_FOUND", "Publicação não encontrada.", nil)
		case errors.Is(err, publicacoes.ErrSituacaoPublicacao):
			WriteError(c, http.StatusConflict, "PUBLICATION_STATUS_CONFLICT", "A situação atual não permite esta operação.", nil)
		case errors.Is(err, publicacoes.ErrPublicacaoComDoacoes):
			WriteError(c, http.StatusConflict, "PUBLICATION_DONATION_CONFLICT", "Existem doações vinculadas que impedem esta operação.", nil)
		case err != nil:
			respostaErroPublicacao(c, err)
		default:
			c.JSON(http.StatusOK, pub)
		}
	}
}
