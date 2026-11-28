package httpapi

import (
	"context"
	"net/http"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/gin-gonic/gin"
)

type ConsultaPublicacoesProprias interface {
	ListarProprias(ctx context.Context, usuarioID string) ([]publicacoes.ResumoProprio, error)
}

// RegisterPublicacoesPropriasRoutes registra a consulta privada da #223.
func RegisterPublicacoesPropriasRoutes(router *gin.Engine, verifier auth.Verifier, consulta ConsultaPublicacoesProprias) {
	if router == nil || verifier == nil || consulta == nil {
		panic("roteador, verificador e consulta são obrigatórios")
	}
	ProtectedRoutes(router, Authenticate(verifier)).GET("/usuarios/me/publicacoes", func(c *gin.Context) {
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
}
