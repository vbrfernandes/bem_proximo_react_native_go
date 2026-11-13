package httpapi

import (
	"context"
	"errors"
	"log"
	"net/http"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
	"github.com/gin-gonic/gin"
)

// RemovedorIdentidade apaga a identidade do usuário no Supabase Auth.
type RemovedorIdentidade interface {
	ExcluirUsuario(ctx context.Context, userID string) error
}

// RegisterDescartarIdentidadePendenteRoute registra
// DELETE /usuarios/me/identidade-pendente atrás da autenticação.
// removedor pode ser nil (sem SUPABASE_SECRET_KEY): a rota responde 503.
func RegisterDescartarIdentidadePendenteRoute(
	router *gin.Engine,
	verificador auth.Verifier,
	consultor ConsultorPerfil,
	removedor RemovedorIdentidade,
) {
	if router == nil || verificador == nil || consultor == nil {
		panic("roteador, verificador e consultor de perfil são obrigatórios")
	}

	ProtectedRoutes(router, Authenticate(verificador)).
		DELETE("/usuarios/me/identidade-pendente", descartarIdentidadePendente(consultor, removedor))
}

// descartarIdentidadePendente apaga a identidade Auth do próprio usuário
// somente quando ela ainda não tem perfil na aplicação (#214).
// Contas com perfil nunca são apagadas por esta rota.
func descartarIdentidadePendente(consultor ConsultorPerfil, removedor RemovedorIdentidade) gin.HandlerFunc {
	return func(c *gin.Context) {
		identidade, ok := auth.IdentityFromContext(c.Request.Context())
		if !ok || identidade.UserID == "" {
			WriteError(c, http.StatusUnauthorized, "UNAUTHENTICATED", "Sessão ausente ou inválida.", nil)
			return
		}

		_, err := consultor.ConsultarPerfil(c.Request.Context(), identidade.UserID)
		switch {
		case err == nil, errors.Is(err, perfil.ErrContaExcluida):
			WriteError(c, http.StatusConflict, "PROFILE_ALREADY_EXISTS", "Perfil já cadastrado.", nil)
			return
		case !errors.Is(err, perfil.ErrPerfilNaoEncontrado):
			WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Erro interno do servidor.", nil)
			return
		}

		if removedor == nil {
			WriteError(c, http.StatusServiceUnavailable, "SERVICE_UNAVAILABLE", "Operação indisponível no momento.", nil)
			return
		}

		if err := removedor.ExcluirUsuario(c.Request.Context(), identidade.UserID); err != nil {
			// Não registra o erro bruto nem o ID para não expor dados.
			log.Print("falha ao descartar identidade pendente no Supabase Auth")
			WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Erro interno do servidor.", nil)
			return
		}

		c.Status(http.StatusNoContent)
	}
}
