package httpapi

import (
	"context"
	"errors"
	"io"
	"mime"
	"net/http"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
	"github.com/gin-gonic/gin"
)

// AtualizadorPerfil representa o serviço de edição.
type AtualizadorPerfil interface {
	AtualizarPerfil(
		ctx context.Context,
		usuarioID string,
		corpo []byte,
	) (perfil.Perfil, error)
}

// Limite de segurança para o corpo da requisição.
const limitePatchPerfil = 64 * 1024

// PatchMeuPerfil atende PATCH /usuarios/me.
func PatchMeuPerfil(atualizador AtualizadorPerfil) gin.HandlerFunc {
	if atualizador == nil {
		panic("serviço de atualização de perfil é obrigatório")
	}

	return func(c *gin.Context) {
		// 1. Recupera o usuário autenticado.
		identidade, ok := auth.IdentityFromContext(
			c.Request.Context(),
		)

		if !ok || identidade.UserID == "" {
			WriteError(
				c, http.StatusUnauthorized,
				"UNAUTHENTICATED",
				"Sessão ausente ou inválida.", nil,
			)
			return
		}

		// 2. Impede seleção de outro usuário por query.
		if c.Request.URL.RawQuery != "" {
			WriteError(
				c, http.StatusUnprocessableEntity,
				"VALIDATION_ERROR",
				"Parâmetros de consulta não são permitidos.", nil,
			)
			return
		}

		// 3. Verifica o formato informado.
		tipo, _, err := mime.ParseMediaType(
			c.GetHeader("Content-Type"),
		)

		if err != nil || tipo != "application/json" {
			WriteError(
				c, http.StatusBadRequest,
				"BAD_REQUEST",
				"Content-Type deve ser application/json.", nil,
			)
			return
		}

		// 4. Lê o corpo respeitando um limite de tamanho.
		if c.Request.Body == nil {
			WriteError(
				c, http.StatusBadRequest,
				"BAD_REQUEST", "Corpo JSON inválido.", nil,
			)
			return
		}

		corpo, err := io.ReadAll(
			io.LimitReader(c.Request.Body, limitePatchPerfil+1),
		)

		if err != nil || len(corpo) > limitePatchPerfil {
			WriteError(
				c, http.StatusBadRequest,
				"BAD_REQUEST",
				"Corpo da requisição inválido ou muito grande.", nil,
			)
			return
		}

		// 5. Encaminha ao serviço de regras de negócio.
		atualizado, err := atualizador.AtualizarPerfil(
			c.Request.Context(),
			identidade.UserID,
			corpo,
		)

		if err != nil {
			var erroCampos *perfil.ErroValidacao

			switch {
			case errors.As(err, &erroCampos):
				WriteError(
					c, http.StatusUnprocessableEntity,
					"VALIDATION_ERROR",
					"Dados inválidos.", erroCampos.Campos,
				)

			case errors.Is(err, perfil.ErrJSONInvalido):
				WriteError(
					c, http.StatusBadRequest,
					"BAD_REQUEST", "Corpo JSON inválido.", nil,
				)

			case errors.Is(err, perfil.ErrPatchInvalido):
				WriteError(
					c, http.StatusUnprocessableEntity,
					"VALIDATION_ERROR", "Dados inválidos.", nil,
				)

			case errors.Is(err, perfil.ErrPerfilNaoEncontrado):
				WriteError(
					c, http.StatusNotFound,
					"PROFILE_NOT_FOUND",
					"Perfil ainda não cadastrado.", nil,
				)

			case errors.Is(err, perfil.ErrContaExcluida):
				WriteError(
					c, http.StatusForbidden,
					"FORBIDDEN",
					"Operação não permitida para esta conta.", nil,
				)

			default:
				WriteError(
					c, http.StatusInternalServerError,
					"INTERNAL_ERROR",
					"Erro interno do servidor.", nil,
				)
			}
			return
		}

		// 6. Retorna o perfil atualizado.
		c.JSON(http.StatusOK, atualizado)
	}
}
