package httpapi

import (
	"context"
	"errors"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/perfil"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/gin-gonic/gin"
	"io"
	"mime"
	"net/http"
)

type FotosPerfil interface {
	Consultar(context.Context, string) ([]byte, error)
	Alterar(context.Context, string, []byte, string) (*string, error)
}

func lerFotoPerfil(c *gin.Context) ([]byte, string, int) {
	const maximo = publicacoes.MaxTamanhoFoto
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maximo+32768)
	r, err := c.Request.MultipartReader()
	if err != nil {
		return nil, "", 400
	}
	p, err := r.NextPart()
	if err != nil || p.FormName() != "foto" || p.FileName() == "" {
		return nil, "", 400
	}
	dados, err := io.ReadAll(io.LimitReader(p, maximo+1))
	var grande *http.MaxBytesError
	if errors.As(err, &grande) || len(dados) > maximo {
		return nil, "", 413
	}
	if err != nil {
		return nil, "", 400
	}
	if _, err = r.NextPart(); err != io.EOF {
		return nil, "", 400
	}
	tipo := http.DetectContentType(dados)
	declarado, _, _ := mime.ParseMediaType(p.Header.Get("Content-Type"))
	if (tipo != "image/jpeg" && tipo != "image/png") || (declarado != "" && declarado != "application/octet-stream" && declarado != tipo) {
		return nil, "", 415
	}
	dados, _, ext, err := publicacoes.NormalizarFoto(dados)
	if err != nil {
		return nil, "", 422
	}
	return dados, ext, 0
}

func RegisterPerfilFotoRoutes(router *gin.Engine, v auth.Verifier, f FotosPerfil) {
	g := ProtectedRoutes(router, Authenticate(v))
	processamentos := make(chan struct{}, 2)
	handler := func(c *gin.Context) {
		ctx := c.Request.Context()
		identidade, ok := auth.IdentityFromContext(ctx)
		if !ok || identidade.UserID == "" {
			WriteError(c, 401, "UNAUTHENTICATED", "Sessão inválida.", nil)
			return
		}
		if c.Request.URL.RawQuery != "" {
			WriteError(c, 422, "VALIDATION_ERROR", "Parâmetros não permitidos.", nil)
			return
		}
		if f == nil {
			WriteError(c, 503, "SERVICE_UNAVAILABLE", "Armazenamento indisponível.", nil)
			return
		}
		c.Header("Cache-Control", "private, no-store")
		var err error
		switch c.Request.Method {
		case "GET":
			var dados []byte
			dados, err = f.Consultar(ctx, identidade.UserID)
			if err == nil {
				c.Data(200, http.DetectContentType(dados), dados)
				return
			}
		case "PUT":
			select {
			case processamentos <- struct{}{}:
				defer func() { <-processamentos }()
			default:
				WriteError(c, 503, "SERVICE_UNAVAILABLE", "Processamento de imagens ocupado. Tente novamente.", nil)
				return
			}
			dados, ext, status := lerFotoPerfil(c)
			if status != 0 {
				WriteError(c, status, "VALIDATION_ERROR", "Envie uma imagem JPEG ou PNG válida dentro dos limites.", nil)
				return
			}
			var versao *string
			versao, err = f.Alterar(ctx, identidade.UserID, dados, ext)
			if err == nil {
				c.JSON(200, gin.H{"foto_perfil": versao})
				return
			}
		case "DELETE":
			_, err = f.Alterar(ctx, identidade.UserID, nil, "")
			if err == nil {
				c.Status(204)
				return
			}
		}
		switch {
		case errors.Is(err, perfil.ErrContaExcluida):
			WriteError(c, 403, "FORBIDDEN", "Conta inativa.", nil)
		case errors.Is(err, perfil.ErrPerfilNaoEncontrado), errors.Is(err, perfil.ErrSemFoto):
			WriteError(c, 404, "NOT_FOUND", "Perfil ou foto não encontrado.", nil)
		default:
			WriteError(c, 503, "SERVICE_UNAVAILABLE", "Não foi possível acessar a foto.", nil)
		}
	}
	for _, metodo := range []string{"GET", "PUT", "DELETE"} {
		g.Handle(metodo, "/usuarios/me/foto", handler)
	}
}

// A leitura institucional é autenticada e não oferece alteração de fotos alheias.
func RegisterInstituicaoFotoRoute(router *gin.Engine, v auth.Verifier, f FotosPerfil) {
	ProtectedRoutes(router, Authenticate(v)).GET("/instituicoes/:id/foto", func(c *gin.Context) {
		c.Header("Cache-Control", "private, no-store")
		c.Header("X-Content-Type-Options", "nosniff")
		if !uuidValido.MatchString(c.Param("id")) || c.Request.URL.RawQuery != "" {
			WriteError(c, 422, "VALIDATION_ERROR", "Identificador ou parâmetros inválidos.", nil)
			return
		}
		consulta, ok := f.(interface {
			ConsultarInstituicao(context.Context, string) ([]byte, error)
		})
		if !ok {
			WriteError(c, 503, "SERVICE_UNAVAILABLE", "Armazenamento indisponível.", nil)
			return
		}
		dados, err := consulta.ConsultarInstituicao(c.Request.Context(), c.Param("id"))
		if errors.Is(err, perfil.ErrSemFoto) || errors.Is(err, perfil.ErrContaExcluida) || errors.Is(err, perfil.ErrPerfilNaoEncontrado) {
			WriteError(c, 404, "NOT_FOUND", "Foto institucional indisponível.", nil)
			return
		}
		if err != nil {
			WriteError(c, 503, "SERVICE_UNAVAILABLE", "Não foi possível acessar a foto.", nil)
			return
		}
		c.Data(200, http.DetectContentType(dados), dados)
	})
}

// A foto da outra pessoa só é lida por quem participa da conversa ou da doação.
func RegisterConversaParticipanteFotoRoute(router *gin.Engine, v auth.Verifier, f FotosPerfil) {
	registrarFotoParticipante(router, v, f, "/conversas/:id/participante/foto", func(f FotosPerfil) func(context.Context, string, string) ([]byte, error) {
		if x, ok := f.(interface {
			ConsultarParticipante(context.Context, string, string) ([]byte, error)
		}); ok {
			return x.ConsultarParticipante
		}
		return nil
	})
}

func RegisterDoacaoParticipanteFotoRoute(router *gin.Engine, v auth.Verifier, f FotosPerfil) {
	registrarFotoParticipante(router, v, f, "/doacoes/:id/participante/foto", func(f FotosPerfil) func(context.Context, string, string) ([]byte, error) {
		if x, ok := f.(interface {
			ConsultarParticipanteDoacao(context.Context, string, string) ([]byte, error)
		}); ok {
			return x.ConsultarParticipanteDoacao
		}
		return nil
	})
}

func registrarFotoParticipante(router *gin.Engine, v auth.Verifier, f FotosPerfil, rota string,
	consulta func(FotosPerfil) func(context.Context, string, string) ([]byte, error)) {
	ProtectedRoutes(router, Authenticate(v)).GET(rota, func(c *gin.Context) {
		c.Header("Cache-Control", "private, no-store")
		c.Header("X-Content-Type-Options", "nosniff")
		identidade, ok := auth.IdentityFromContext(c.Request.Context())
		if !ok || identidade.UserID == "" {
			WriteError(c, 401, "UNAUTHENTICATED", "Sessão inválida.", nil)
			return
		}
		if !uuidValido.MatchString(c.Param("id")) || c.Request.URL.RawQuery != "" {
			WriteError(c, 422, "VALIDATION_ERROR", "Identificador ou parâmetros inválidos.", nil)
			return
		}
		buscar := consulta(f)
		if buscar == nil {
			WriteError(c, 503, "SERVICE_UNAVAILABLE", "Armazenamento indisponível.", nil)
			return
		}
		dados, err := buscar(c.Request.Context(), identidade.UserID, c.Param("id"))
		if errors.Is(err, perfil.ErrContaExcluida) {
			WriteError(c, 403, "FORBIDDEN", "Conta inativa.", nil)
			return
		}
		if errors.Is(err, perfil.ErrSemFoto) {
			WriteError(c, 404, "NOT_FOUND", "Foto indisponível.", nil)
			return
		}
		if err != nil {
			WriteError(c, 503, "SERVICE_UNAVAILABLE", "Não foi possível acessar a foto.", nil)
			return
		}
		c.Data(200, http.DetectContentType(dados), dados)
	})
}
