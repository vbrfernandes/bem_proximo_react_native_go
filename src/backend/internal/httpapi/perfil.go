package httpapi

import (
	"context"
	"errors"
	"net/http"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
	"github.com/gin-gonic/gin"
)

// ConsultorPerfil define a capacidade necessária para
// consultar um perfil pelo identificador autenticado.
type ConsultorPerfil interface {
	ConsultarPerfil(
		ctx context.Context,
		usuarioID string,
	) (perfil.Perfil, error)
}

// GetMeuPerfil constrói o handler para GET /usuarios/me.
func GetMeuPerfil(consultor ConsultorPerfil) gin.HandlerFunc {
	if consultor == nil {
		panic("serviço de consulta de perfil é obrigatório")
	}

	return func(c *gin.Context) {
		identidade, ok := auth.IdentityFromContext(
			c.Request.Context(),
		)

		if !ok || identidade.UserID == "" {
			WriteError(
				c,
				http.StatusUnauthorized,
				"UNAUTHENTICATED",
				"Sessão ausente ou inválida.",
				nil,
			)
			return
		}

		if c.Request.URL.RawQuery != "" {
			WriteError(
				c,
				http.StatusUnprocessableEntity,
				"VALIDATION_ERROR",
				"Parâmetros de consulta não são permitidos.",
				nil,
			)
			return
		}

		resultado, err := consultor.ConsultarPerfil(
			c.Request.Context(),
			identidade.UserID,
		)

		switch {
		case errors.Is(err, perfil.ErrPerfilNaoEncontrado):
			WriteError(
				c,
				http.StatusNotFound,
				"PROFILE_NOT_FOUND",
				"Perfil ainda não cadastrado.",
				nil,
			)
			return

		case errors.Is(err, perfil.ErrContaExcluida):
			WriteError(
				c,
				http.StatusForbidden,
				"FORBIDDEN",
				"Operação não permitida para esta conta.",
				nil,
			)
			return

		case err != nil:
			WriteError(
				c,
				http.StatusInternalServerError,
				"INTERNAL_ERROR",
				"Erro interno do servidor.",
				nil,
			)
			return
		}

		c.JSON(http.StatusOK, resultado)
	}
}
