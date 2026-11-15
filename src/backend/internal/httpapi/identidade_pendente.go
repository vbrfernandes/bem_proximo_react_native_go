package httpapi

import (
	"context"
	"errors"
	"log"
	"net/http"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/usuarios"
	"github.com/gin-gonic/gin"
)

// RemovedorIdentidade apaga a identidade do usuário no Supabase Auth.
type RemovedorIdentidade interface {
	ExcluirUsuario(ctx context.Context, userID string) error
}

// TravaCadastro executa uma ação com o cadastro do usuário travado.
// É a mesma trava usada pelo POST /usuarios/perfil (usuarios.RepositorioPostgres).
type TravaCadastro interface {
	ComCadastroTravado(ctx context.Context, usuarioID string, acao func(context.Context) error) error
}

// O repositório de usuários é a trava real usada em produção.
var _ TravaCadastro = (*usuarios.RepositorioPostgres)(nil)

// errContaComPerfil interrompe o descarte quando a conta já tem perfil.
var errContaComPerfil = errors.New("conta com perfil")

// RegisterDescartarIdentidadePendenteRoute registra
// DELETE /usuarios/me/identidade-pendente atrás da autenticação.
// removedor pode ser nil (sem SUPABASE_SECRET_KEY): a rota responde 503.
func RegisterDescartarIdentidadePendenteRoute(
	router *gin.Engine,
	verificador auth.Verifier,
	consultor ConsultorPerfil,
	trava TravaCadastro,
	removedor RemovedorIdentidade,
) {
	if router == nil || verificador == nil || consultor == nil || trava == nil {
		panic("roteador, verificador, consultor de perfil e trava de cadastro são obrigatórios")
	}

	ProtectedRoutes(router, Authenticate(verificador)).
		DELETE("/usuarios/me/identidade-pendente", descartarIdentidadePendente(consultor, trava, removedor))
}

// descartarIdentidadePendente apaga a identidade Auth do próprio usuário
// somente quando ela ainda não tem perfil na aplicação (#214).
// Contas com perfil nunca são apagadas por esta rota: a consulta e a exclusão
// rodam com o cadastro travado, então um POST de perfil paralelo da mesma
// identidade espera o descarte terminar (e falha, pois a identidade some).
func descartarIdentidadePendente(
	consultor ConsultorPerfil,
	trava TravaCadastro,
	removedor RemovedorIdentidade,
) gin.HandlerFunc {
	return func(c *gin.Context) {
		identidade, ok := auth.IdentityFromContext(c.Request.Context())
		if !ok || identidade.UserID == "" {
			WriteError(c, http.StatusUnauthorized, "UNAUTHENTICATED", "Sessão ausente ou inválida.", nil)
			return
		}

		if removedor == nil {
			WriteError(c, http.StatusServiceUnavailable, "SERVICE_UNAVAILABLE", "Operação indisponível no momento.", nil)
			return
		}

		err := trava.ComCadastroTravado(c.Request.Context(), identidade.UserID, func(ctx context.Context) error {
			_, err := consultor.ConsultarPerfil(ctx, identidade.UserID)
			switch {
			case err == nil, errors.Is(err, perfil.ErrContaExcluida):
				return errContaComPerfil
			case !errors.Is(err, perfil.ErrPerfilNaoEncontrado):
				return err
			}
			return removedor.ExcluirUsuario(ctx, identidade.UserID)
		})

		switch {
		case errors.Is(err, errContaComPerfil):
			WriteError(c, http.StatusConflict, "PROFILE_ALREADY_EXISTS", "Perfil já cadastrado.", nil)
		case err != nil:
			// Não registra o erro bruto nem o ID para não expor dados.
			log.Print("falha ao descartar identidade pendente")
			WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Erro interno do servidor.", nil)
		default:
			c.Status(http.StatusNoContent)
		}
	}
}
