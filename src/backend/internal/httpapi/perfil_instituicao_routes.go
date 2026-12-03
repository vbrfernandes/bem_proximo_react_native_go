package httpapi

import (
	"context"
	"errors"
	"net/http"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/oportunidades"
	"github.com/gin-gonic/gin"
)

type ConsultorPerfilInstitucional interface {
	ConsultarPerfilInstitucional(context.Context, string) (oportunidades.PerfilInstitucional, error)
}

func RegisterPerfilInstitucionalRoute(router *gin.Engine, verificador auth.Verifier, consulta ConsultorPerfilInstitucional) {
	if router == nil || verificador == nil || consulta == nil {
		panic("dependências do perfil institucional obrigatórias")
	}
	ProtectedRoutes(router, Authenticate(verificador)).GET("/instituicoes/:id", func(c *gin.Context) {
		id := c.Param("id")
		if !uuidValido.MatchString(id) {
			WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Identificador inválido.", nil)
			return
		}
		perfil, err := consulta.ConsultarPerfilInstitucional(c.Request.Context(), id)
		if errors.Is(err, oportunidades.ErrNaoEncontrada) {
			WriteError(c, http.StatusNotFound, "NOT_FOUND", "Instituição não encontrada.", nil)
			return
		}
		if err != nil {
			if tratarConsultaCancelada(c, err) {
				return
			}

			WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Não foi possível consultar a instituição.", nil)
			return
		}
		c.JSON(http.StatusOK, perfil)
	})
}
