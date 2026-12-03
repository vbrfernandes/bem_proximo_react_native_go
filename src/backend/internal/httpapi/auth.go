package httpapi

import (
	"context"
	"errors"
	"log"
	"net/http"
	"strings"
	"time"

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

		inicio := time.Now()

		identity, err := verifier.Verify(c.Request.Context(), parts[1])
		if errors.Is(err, auth.ErrInvalidToken) {
			WriteError(c, http.StatusUnauthorized, "UNAUTHENTICATED", "Sessão ausente ou inválida.", nil)
			return
		}
		if err != nil {
			if tratarConsultaCancelada(c, err) {
				return
			}

			motivo, _ := authFailure(err)

			log.Printf(
				"[AUTH] falha na verificação | metodo=%s | rota=%s | duracao=%s | motivo=%s",
				c.Request.Method,
				c.FullPath(),
				time.Since(inicio),
				motivo,
			)

			if errors.Is(err, auth.ErrAuthUnavailable) ||
				errors.Is(err, context.DeadlineExceeded) ||
				motivo == "timeout" {
				WriteError(
					c,
					http.StatusServiceUnavailable,
					"SERVICE_UNAVAILABLE",
					"Serviço de autenticação temporariamente indisponível. Tente novamente.",
					nil,
				)
				return
			}

			WriteError(
				c,
				http.StatusInternalServerError,
				"INTERNAL_ERROR",
				"Erro interno do servidor.",
				nil,
			)
			return
		}

		c.Request = c.Request.WithContext(auth.WithIdentity(c.Request.Context(), identity))
		c.Next()
	}
}
