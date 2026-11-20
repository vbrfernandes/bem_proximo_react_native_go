package httpapi

import (
	"context"
	"errors"
	"net/http"

	"strings"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
	"github.com/gin-gonic/gin"
)

// ExcluidorConta define a operacao exigida pelo handler.
type ExcluidorConta interface {
	ExcluirConta(ctx context.Context, usuarioID string) error
}

// DeleteMinhaConta atende DELETE /usuarios/me.
func DeleteMinhaConta(excluidor ExcluidorConta) gin.HandlerFunc {
	if excluidor == nil {
		panic("servico de exclusao de conta e obrigatorio")
	}

	return func(c *gin.Context) {
		identidade, ok := auth.IdentityFromContext(c.Request.Context())

		if !ok || identidade.UserID == "" {
			WriteError(c, http.StatusUnauthorized,
				"UNAUTHENTICATED",
				"Sessao ausente ou invalida.", nil)
			return
		}

		// Impede a escolha de outra conta por query string.
		if c.Request.URL.RawQuery != "" {
			WriteError(c, http.StatusUnprocessableEntity,
				"VALIDATION_ERROR",
				"Parametros de consulta nao sao permitidos.", nil)
			return
		}

		// A operacao nao recebe dados no corpo.
		if c.Request.ContentLength != 0 {
			WriteError(c, http.StatusBadRequest,
				"BAD_REQUEST",
				"Esta operacao nao aceita corpo de requisicao.", nil)
			return
		}

		// A autenticação já foi validada pelo middleware
		// Authenticate, que consulta o Supabase Auth.
		//
		// Aqui exigimos que o MESMO token tenha sido
		// emitido após autenticação recente por senha.
		partes := strings.Fields(c.GetHeader("Authorization"))

		if len(partes) != 2 ||
			!auth.SenhaRecenteEmTokenVerificado(
				partes[1],
				identidade.UserID,
				time.Now(),
			) {

			WriteError(
				c,
				http.StatusForbidden,
				"RECENT_AUTH_REQUIRED",
				"Confirme sua senha novamente para excluir a conta.",
				nil,
			)
			return
		}

		err := excluidor.ExcluirConta(
			c.Request.Context(),
			identidade.UserID,
		)

		switch {
		case errors.Is(err, perfil.ErrPerfilNaoEncontrado):
			WriteError(c, http.StatusNotFound,
				"PROFILE_NOT_FOUND",
				"Perfil ainda nao cadastrado.", nil)

		case errors.Is(err, perfil.ErrContaExcluida):
			WriteError(c, http.StatusForbidden,
				"FORBIDDEN",
				"Operacao nao permitida para esta conta.", nil)

		case errors.Is(err, auth.ErrAdminIndisponivel):
			WriteError(c, http.StatusServiceUnavailable,
				"SERVICE_UNAVAILABLE",
				"Servico de exclusao temporariamente indisponivel.", nil)

		case err != nil:
			WriteError(c, http.StatusInternalServerError,
				"INTERNAL_ERROR",
				"Erro interno do servidor.", nil)

		default:
			c.Status(http.StatusNoContent)
		}
	}
}
