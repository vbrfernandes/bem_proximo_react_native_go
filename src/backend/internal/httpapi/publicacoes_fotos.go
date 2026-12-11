package httpapi

import (
	"context"
	"errors"
	"io"
	"mime"
	"net/http"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/gin-gonic/gin"
)

// ServicoPublicacoesFotos reúne as operações
// de gerenciamento e visualização de fotos.
type ServicoPublicacoesFotos interface {
	ListarProprias(
		ctx context.Context,
		usuarioID string,
		publicacaoID string,
	) ([]publicacoes.FotoPublicacao, error)

	Adicionar(
		ctx context.Context,
		usuarioID string,
		publicacaoID string,
		dados []byte,
		solicitacaoID string,
	) (publicacoes.FotoPublicacao, error)

	Substituir(
		ctx context.Context,
		usuarioID string,
		publicacaoID string,
		fotoID string,
		dados []byte,
	) (publicacoes.FotoPublicacao, error)

	Remover(
		ctx context.Context,
		usuarioID string,
		publicacaoID string,
		fotoID string,
	) error

	BaixarFoto(
		ctx context.Context,
		usuarioID string,
		publicacaoID string,
		fotoID string,
	) ([]byte, string, error)
}

// Limita o arquivo e os cabeçalhos do multipart.
const limiteCorpoFoto = publicacoes.MaxTamanhoFoto + 64*1024

// Limites independentes para processamento de fotos.
const (
	maxUploadsFotosSimultaneos   = 2
	maxDownloadsFotosSimultaneos = 4
)

// RegisterPublicacoesFotosRoutes registra as rotas
// autenticadas de fotos de publicações (#297).
func RegisterPublicacoesFotosRoutes(
	router *gin.Engine,
	verificador auth.Verifier,
	servico ServicoPublicacoesFotos,
) {
	if router == nil || verificador == nil {
		panic("roteador e verificador são obrigatórios")
	}

	protegidas := ProtectedRoutes(
		router,
		Authenticate(verificador),
	)

	registrarRecuperacaoFotos(protegidas, servico)

	limiteUploads := make(
		chan struct{},
		maxUploadsFotosSimultaneos,
	)

	limiteDownloads := make(
		chan struct{},
		maxDownloadsFotosSimultaneos,
	)

	protegidas.GET(
		"/usuarios/me/publicacoes/:id/fotos",
		operarFotoPublicacao(servico, "listar", nil),
	)

	protegidas.POST(
		"/usuarios/me/publicacoes/:id/fotos",
		operarFotoPublicacao(servico, "adicionar", limiteUploads),
	)

	protegidas.PUT(
		"/usuarios/me/publicacoes/:id/fotos/:fotoId",
		operarFotoPublicacao(servico, "substituir", limiteUploads),
	)

	protegidas.DELETE(
		"/usuarios/me/publicacoes/:id/fotos/:fotoId",
		operarFotoPublicacao(servico, "remover", nil),
	)

	protegidas.GET(
		"/publicacoes/:id/fotos/:fotoId/conteudo",
		operarFotoPublicacao(servico, "baixar", limiteDownloads),
	)

}

func operarFotoPublicacao(
	servico ServicoPublicacoesFotos,
	operacao string,
	limiteOperacoes chan struct{},
) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("Cache-Control", "no-store")

		usuarioID, ok := usuarioDaRequisicao(c)

		if !ok {
			return
		}

		if servico == nil {
			respostaErroFoto(
				c,
				publicacoes.ErrStorageIndisponivel,
			)

			return
		}

		ctx, ok := contextoFotoHTTP(c)
		if !ok {
			return
		}

		publicacaoID := c.Param("id")
		fotoID := c.Param("fotoId")

		if !uuidValido.MatchString(publicacaoID) {
			respostaErroFoto(
				c,
				publicacoes.ErrPublicacaoPropriaNaoEncontrada,
			)

			return
		}

		if operacao == "substituir" ||
			operacao == "remover" ||
			operacao == "baixar" {
			if !uuidValido.MatchString(fotoID) {
				respostaErroFoto(
					c,
					publicacoes.ErrFotoNaoEncontrada,
				)

				return
			}
		}

		// Aplica o limite específico da operação.
		// Listagem e remoção não ocupam vagas de processamento.
		if limiteOperacoes != nil {

			select {
			case limiteOperacoes <- struct{}{}:
				defer func() {
					<-limiteOperacoes
				}()

			default:
				c.Header("Retry-After", "2")

				WriteError(
					c,
					http.StatusServiceUnavailable,
					"SERVICE_UNAVAILABLE",
					"Muitas fotos sendo processadas. Tente novamente.",
					nil,
				)

				return
			}
		}

		switch operacao {
		case "listar":
			fotos, err := servico.ListarProprias(
				ctx,
				usuarioID,
				publicacaoID,
			)

			if err != nil {
				respostaErroFoto(c, err)
				return
			}

			if fotos == nil {
				fotos = make(
					[]publicacoes.FotoPublicacao,
					0,
				)
			}

			c.JSON(http.StatusOK, gin.H{
				"fotos": fotos,
			})

		case "adicionar", "substituir":
			dados, ok := lerArquivoFoto(c)

			if !ok {
				return
			}

			var foto publicacoes.FotoPublicacao
			var err error

			status := http.StatusCreated

			if operacao == "adicionar" {
				solicitacaoID := c.GetHeader("Idempotency-Key")

				if !uuidValido.MatchString(solicitacaoID) {
					WriteError(
						c,
						http.StatusUnprocessableEntity,
						"VALIDATION_ERROR",
						"Informe um UUID válido no cabeçalho Idempotency-Key.",
						nil,
					)

					return
				}

				foto, err = servico.Adicionar(
					ctx,
					usuarioID,
					publicacaoID,
					dados,
					solicitacaoID,
				)

			} else {
				status = http.StatusOK

				foto, err = servico.Substituir(
					ctx,
					usuarioID,
					publicacaoID,
					fotoID,
					dados,
				)
			}

			if err != nil {
				respostaErroFoto(c, err)
				return
			}

			c.JSON(status, foto)

		case "remover":
			err := servico.Remover(
				ctx,
				usuarioID,
				publicacaoID,
				fotoID,
			)

			if err != nil {
				respostaErroFoto(c, err)
				return
			}

			c.Status(http.StatusNoContent)

		case "baixar":
			dados, tipoMime, err := servico.BaixarFoto(
				ctx,
				usuarioID,
				publicacaoID,
				fotoID,
			)

			if err != nil {
				respostaErroFoto(c, err)
				return
			}

			c.Header(
				"X-Content-Type-Options",
				"nosniff",
			)

			c.Header(
				"Content-Disposition",
				"inline",
			)

			c.Data(
				http.StatusOK,
				tipoMime,
				dados,
			)

		default:
			WriteError(
				c,
				http.StatusInternalServerError,
				"INTERNAL_ERROR",
				"Operação inválida.",
				nil,
			)
		}
	}
}

// lerArquivoFoto aceita exatamente um arquivo
// multipart/form-data no campo "foto".
func lerArquivoFoto(
	c *gin.Context,
) ([]byte, bool) {
	tipo, parametros, err := mime.ParseMediaType(
		c.GetHeader("Content-Type"),
	)

	if err != nil ||
		tipo != "multipart/form-data" ||
		parametros["boundary"] == "" {
		WriteError(
			c,
			http.StatusUnsupportedMediaType,
			"UNSUPPORTED_MEDIA_TYPE",
			"Envie a foto como multipart/form-data.",
			nil,
		)

		return nil, false
	}

	if c.Request.ContentLength > int64(limiteCorpoFoto) {
		respostaFotoMuitoGrande(c)
		return nil, false
	}

	c.Request.Body = http.MaxBytesReader(
		c.Writer,
		c.Request.Body,
		int64(limiteCorpoFoto),
	)

	leitor, err := c.Request.MultipartReader()

	if err != nil {
		respostaMultipartFotoInvalido(c, err)
		return nil, false
	}

	parte, err := leitor.NextPart()

	if err != nil {
		respostaMultipartFotoInvalido(c, err)
		return nil, false
	}

	if parte.FormName() != "foto" ||
		parte.FileName() == "" {
		respostaMultipartFotoInvalido(c, nil)
		return nil, false
	}

	dados, err := io.ReadAll(
		io.LimitReader(
			parte,
			int64(publicacoes.MaxTamanhoFoto)+1,
		),
	)

	if err != nil {
		respostaMultipartFotoInvalido(c, err)
		return nil, false
	}

	if len(dados) > publicacoes.MaxTamanhoFoto {
		respostaFotoMuitoGrande(c)
		return nil, false
	}

	if len(dados) == 0 {
		respostaErroFoto(
			c,
			publicacoes.ErrFotoInvalida,
		)

		return nil, false
	}

	// Não permite outros arquivos nem campos adicionais.
	_, err = leitor.NextPart()

	if err != io.EOF {
		respostaMultipartFotoInvalido(c, err)
		return nil, false
	}

	if _, err := io.Copy(
		io.Discard,
		c.Request.Body,
	); err != nil {
		respostaMultipartFotoInvalido(c, err)
		return nil, false
	}

	return dados, true
}

func respostaFotoMuitoGrande(c *gin.Context) {
	WriteError(
		c,
		http.StatusRequestEntityTooLarge,
		"PHOTO_TOO_LARGE",
		"A foto deve possuir no máximo 5 MiB.",
		nil,
	)
}

func respostaMultipartFotoInvalido(
	c *gin.Context,
	err error,
) {
	var erroLimite *http.MaxBytesError

	if errors.As(err, &erroLimite) {
		respostaFotoMuitoGrande(c)
		return
	}

	WriteError(
		c,
		http.StatusBadRequest,
		"BAD_REQUEST",
		"Envie exatamente um arquivo no campo foto.",
		nil,
	)
}

func respostaErroFoto(
	c *gin.Context,
	err error,
) {
	switch {
	case errors.Is(err, publicacoes.ErrSessaoFotoConflito):
		WriteError(c, http.StatusConflict, "PHOTO_SESSION_CONFLICT", err.Error(), nil)
	case errors.Is(err, publicacoes.ErrOperacaoFotoRejeitada):
		WriteError(c, http.StatusConflict, "PHOTO_OPERATION_REJECTED", err.Error(), nil)

	case errors.Is(err, publicacoes.ErrChaveFotoConflito):
		WriteError(
			c,
			http.StatusConflict,
			"PHOTO_IDEMPOTENCY_CONFLICT",
			"A chave de envio já foi utilizada em outra operação de foto.",
			nil,
		)

	case errors.Is(
		err,
		publicacoes.ErrPublicacaoPropriaNaoEncontrada,
	):
		WriteError(
			c,
			http.StatusNotFound,
			"PUBLICATION_NOT_FOUND",
			"Publicação não encontrada.",
			nil,
		)

	case errors.Is(
		err,
		publicacoes.ErrFotoNaoEncontrada,
	):
		WriteError(
			c,
			http.StatusNotFound,
			"PHOTO_NOT_FOUND",
			"Foto não encontrada.",
			nil,
		)

	case errors.Is(
		err,
		publicacoes.ErrLimiteFotos,
	):
		WriteError(
			c,
			http.StatusConflict,
			"PHOTO_LIMIT_REACHED",
			"A publicação permite até cinco fotos.",
			nil,
		)

	case errors.Is(
		err,
		publicacoes.ErrSituacaoPublicacao,
	):
		WriteError(
			c,
			http.StatusConflict,
			"PUBLICATION_STATUS_CONFLICT",
			"A situação atual não permite esta operação.",
			nil,
		)

	case errors.Is(
		err,
		publicacoes.ErrPublicacaoComDoacoes,
	):
		WriteError(
			c,
			http.StatusConflict,
			"PUBLICATION_DONATION_CONFLICT",
			"Existem doações vinculadas que impedem esta operação.",
			nil,
		)

	case errors.Is(
		err,
		publicacoes.ErrStorageIndisponivel,
	):
		WriteError(
			c,
			http.StatusServiceUnavailable,
			"SERVICE_UNAVAILABLE",
			"Armazenamento temporariamente indisponível. Tente novamente.",
			nil,
		)

	case errors.Is(
		err,
		publicacoes.ErrFotoInvalida,
	):
		WriteError(
			c,
			http.StatusUnprocessableEntity,
			"VALIDATION_ERROR",
			"Foto inválida. Utilize JPEG, PNG ou WebP de até 5 MiB.",
			nil,
		)

	default:
		respostaErroPublicacao(c, err)
	}
}
