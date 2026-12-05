package httpapi

import (
	"context"
	"net/http"
	"strconv"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/gin-gonic/gin"
)

type servicoRecuperacaoFotos interface {
	Reconciliar(context.Context, string, string, string, string, string) (publicacoes.ResultadoOperacaoFoto, error)
	FinalizarInicial(context.Context, string, string) (publicacoes.Publicacao, error)
	RetomarFotos(context.Context, string, string) (publicacoes.Publicacao, error)
}

func registrarRecuperacaoFotos(grupo *gin.RouterGroup, servico ServicoPublicacoesFotos) {
	grupo.POST("/usuarios/me/publicacoes/:id/fotos/reconciliar/:chave", func(c *gin.Context) {
		c.Header("Cache-Control", "no-store")
		usuario, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		s, ok := servico.(servicoRecuperacaoFotos)
		if !ok {
			respostaErroFoto(c, publicacoes.ErrStorageIndisponivel)
			return
		}
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 1024)
		var corpo struct {
			Operacao string `json:"operacao"`
			Alvo     string `json:"alvo"`
		}
		if c.ShouldBindJSON(&corpo) != nil {
			respostaErroFoto(c, publicacoes.ErrFotoInvalida)
			return
		}
		r, err := s.Reconciliar(c.Request.Context(), usuario, c.Param("id"), c.Param("chave"), corpo.Operacao, corpo.Alvo)
		if err != nil {
			respostaErroFoto(c, err)
			return
		}
		c.JSON(http.StatusOK, r)
	})
	grupo.POST("/usuarios/me/publicacoes/:id/fotos/finalizar", func(c *gin.Context) {
		c.Header("Cache-Control", "no-store")
		usuario, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		s, ok := servico.(servicoRecuperacaoFotos)
		if !ok {
			respostaErroFoto(c, publicacoes.ErrStorageIndisponivel)
			return
		}
		ctx, ok := contextoFotoHTTP(c)
		if !ok {
			return
		}
		r, err := s.FinalizarInicial(ctx, usuario, c.Param("id"))
		if err != nil {
			respostaErroFoto(c, err)
			return
		}
		c.JSON(http.StatusOK, r)
	})
	grupo.POST("/usuarios/me/publicacoes/:id/fotos/retomar", func(c *gin.Context) {
		c.Header("Cache-Control", "no-store")
		usuario, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		s, ok := servico.(servicoRecuperacaoFotos)
		if !ok {
			respostaErroFoto(c, publicacoes.ErrStorageIndisponivel)
			return
		}
		p, err := s.RetomarFotos(c.Request.Context(), usuario, c.Param("id"))
		if err != nil {
			respostaErroFoto(c, err)
			return
		}
		c.JSON(http.StatusOK, p)
	})

}

func contextoFotoHTTP(c *gin.Context) (context.Context, bool) {
	chave := c.GetHeader("Idempotency-Key")
	if chave != "" && !uuidValido.MatchString(chave) {
		respostaErroFoto(c, publicacoes.ErrFotoInvalida)
		return nil, false
	}
	versao := int64(-1)
	if raw := c.GetHeader("X-Fotos-Versao"); raw != "" {
		var err error
		versao, err = strconv.ParseInt(raw, 10, 64)
		if err != nil || versao < 0 {
			respostaErroFoto(c, publicacoes.ErrFotoInvalida)
			return nil, false
		}
	}
	return publicacoes.ContextoOperacaoFoto(c.Request.Context(), chave, c.GetHeader("X-Envio-Inicial") == "true", versao), true
}
