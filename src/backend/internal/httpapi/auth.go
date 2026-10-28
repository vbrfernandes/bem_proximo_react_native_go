package httpapi

import (
	"errors"
	"net/http"
	"strings"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/gin-gonic/gin"
)

func Authenticate(verifier auth.Verifier) gin.HandlerFunc {
	if verifier == nil {
		panic("token verifier is required for authenticated routes")
	}

	return func(c *gin.Context) {
		parts := strings.Fields(c.GetHeader("Authorization"))
		if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
			WriteError(c, http.StatusUnauthorized, "UNAUTHENTICATED", "Sessão ausente ou inválida.", nil)
			return
		}

		identity, err := verifier.Verify(c.Request.Context(), parts[1])
		if errors.Is(err, auth.ErrInvalidToken) {
			WriteError(c, http.StatusUnauthorized, "UNAUTHENTICATED", "Sessão ausente ou inválida.", nil)
			return
		}
		if err != nil {
			WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Erro interno do servidor.", nil)
			return
		}

		c.Request = c.Request.WithContext(auth.WithIdentity(c.Request.Context(), identity))
		c.Next()
	}
}
