package httpapi

import (
	"context"
	"errors"
	"io"
	"log"
	"math"
	"net"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/oportunidades"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgconn"
)

type ConsultorOportunidades interface {
	Listar(context.Context, oportunidades.Filtros) (oportunidades.Pagina, error)
	Detalhar(context.Context, string, string) (oportunidades.Oportunidade, error)
}

var uuidValido = regexp.MustCompile(`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`)

func RegisterOportunidadesRoutes(router *gin.Engine, verificador auth.Verifier, consulta ConsultorOportunidades) {
	if router == nil || verificador == nil || consulta == nil {
		panic("dependências das oportunidades obrigatórias")
	}

	group := ProtectedRoutes(router, Authenticate(verificador))

	group.GET("/oportunidades", func(c *gin.Context) {
		f, ok := lerFiltros(c)
		if !ok {
			return
		}

		identidade, _ := auth.IdentityFromContext(c.Request.Context())
		f.UsuarioID = identidade.UserID

		c.Header("Cache-Control", "no-store")

		inicio := time.Now()

		dados, err := consulta.Listar(c.Request.Context(), f)

		if errors.Is(err, oportunidades.ErrSemConsentimento) {
			WriteError(
				c,
				http.StatusForbidden,
				"LOCATION_CONSENT_REQUIRED",
				"Autorize o uso da localização em Privacidade.",
				nil,
			)
			return
		}

		if err != nil {
			if tratarConsultaCancelada(c, err) {
				return
			}

			registrarFalhaOportunidades(f, err, time.Since(inicio))

			WriteError(
				c,
				http.StatusInternalServerError,
				"INTERNAL_ERROR",
				"Não foi possível consultar oportunidades.",
				nil,
			)
			return
		}

		c.JSON(http.StatusOK, dados)
	})

	group.GET("/oportunidades/:tipo/:id", func(c *gin.Context) {
		c.Header("Cache-Control", "no-store")

		tipo := c.Param("tipo")

		if !tipoValido(tipo) {
			WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Tipo de oportunidade inválido.", nil)
			return
		}

		id := c.Param("id")

		if !uuidValido.MatchString(id) {
			WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Identificador inválido.", nil)
			return
		}

		dado, err := consulta.Detalhar(c.Request.Context(), id, tipo)

		if errors.Is(err, oportunidades.ErrNaoEncontrada) {
			WriteError(c, http.StatusNotFound, "NOT_FOUND", "Oportunidade não encontrada.", nil)
			return
		}

		if err != nil {
			if tratarConsultaCancelada(c, err) {
				return
			}

			WriteError(
				c,
				http.StatusInternalServerError,
				"INTERNAL_ERROR",
				"Não foi possível consultar a oportunidade.",
				nil,
			)
			return
		}

		c.JSON(http.StatusOK, dado)
	})
}

func tipoValido(tipo string) bool {
	switch tipo {
	case "pedido", "oferta", "campanha", "instituicao":
		return true
	}

	return false
}

func lerFiltros(c *gin.Context) (oportunidades.Filtros, bool) {
	f := oportunidades.Filtros{
		Tipo:        strings.TrimSpace(c.DefaultQuery("tipo", "")),
		Busca:       strings.TrimSpace(c.DefaultQuery("busca", "")),
		Categoria:   strings.TrimSpace(c.Query("categoria")),
		Prioridade:  strings.TrimSpace(c.Query("prioridade")),
		Localizacao: strings.TrimSpace(c.Query("localizacao")),
		Ordem:       c.DefaultQuery("ordem", "recentes"),
		Pagina:      1,
		Limite:      20,
	}

	if f.Tipo != "" && !tipoValido(f.Tipo) {
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Tipo inválido.", nil)
		return f, false
	}

	if f.Ordem != "recentes" && f.Ordem != "titulo" && f.Ordem != "prioridade" && f.Ordem != "proximidade" {
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Ordenação inválida.", nil)
		return f, false
	}

	if len([]rune(f.Busca)) > 120 {
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Busca muito longa (máximo 120 caracteres).", nil)
		return f, false
	}

	if f.Prioridade != "" && f.Prioridade != "URGENTE" && f.Prioridade != "ALTA" && f.Prioridade != "MEDIA" && f.Prioridade != "BAIXA" {
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Prioridade inválida.", nil)
		return f, false
	}

	if len([]rune(f.Categoria)) > 100 || len([]rune(f.Localizacao)) > 120 {
		WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Filtro textual muito longo.", nil)
		return f, false
	}

	invalido := func() (oportunidades.Filtros, bool) {
		WriteError(
			c,
			http.StatusUnprocessableEntity,
			"VALIDATION_ERROR",
			"Coordenadas ou raio inválidos. Informe latitude/longitude válidas e raio em metros (1 a 200000).",
			nil,
		)
		return f, false
	}

	if c.Query("latitude") != "" || c.Query("longitude") != "" {
		lat, err := strconv.ParseFloat(c.Query("latitude"), 64)

		if err != nil || math.IsNaN(lat) || math.IsInf(lat, 0) || lat < -90 || lat > 90 {
			return invalido()
		}

		lng, err := strconv.ParseFloat(c.Query("longitude"), 64)

		if err != nil || math.IsNaN(lng) || math.IsInf(lng, 0) || lng < -180 || lng > 180 {
			return invalido()
		}

		f.Latitude = &lat
		f.Longitude = &lng
	}

	if c.Query("distancia_maxima") != "" {
		raio, err := strconv.ParseFloat(c.Query("distancia_maxima"), 64)

		if err != nil || math.IsNaN(raio) || math.IsInf(raio, 0) || raio < 1 || raio > 200000 || f.Latitude == nil {
			return invalido()
		}

		f.DistanciaMaxima = &raio
	}

	if f.Ordem == "proximidade" && f.Latitude == nil {
		return invalido()
	}

	if raw := c.Query("mapa"); raw != "" {
		if raw != "true" && raw != "false" {
			return invalido()
		}

		f.SomenteMapa = raw == "true"
	}

	if raw := c.Query("pagina"); raw != "" {
		p, err := strconv.Atoi(raw)

		if err != nil || p < 1 || p > 10000 {
			WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Página inválida.", nil)
			return f, false
		}

		f.Pagina = p
	}

	if raw := c.Query("limite"); raw != "" {
		l, err := strconv.Atoi(raw)

		if err != nil || l < 1 || l > 50 {
			WriteError(c, http.StatusUnprocessableEntity, "VALIDATION_ERROR", "Limite deve estar entre 1 e 50.", nil)
			return f, false
		}

		f.Limite = l
	}

	return f, true
}

func registrarFalhaOportunidades(
	filtros oportunidades.Filtros,
	err error,
	duracao time.Duration,
) {
	motivo := "unexpected_error"
	etapa := "desconhecida"
	sqlstate := "-"

	switch {
	case strings.HasPrefix(err.Error(), "listar oportunidades:"):
		etapa = "executar_consulta"

	case strings.HasPrefix(err.Error(), "ler oportunidade:"):
		etapa = "ler_registro"

	case strings.HasPrefix(err.Error(), "percorrer oportunidades:"):
		etapa = "percorrer_resultados"
	}

	var erroPostgres *pgconn.PgError
	var erroRede net.Error

	switch {
	case errors.Is(err, context.Canceled):
		motivo = "context_canceled"

	case errors.Is(err, context.DeadlineExceeded):
		motivo = "timeout"

	case errors.As(err, &erroPostgres):
		motivo = "postgres_error"
		sqlstate = erroPostgres.Code

	case errors.As(err, &erroRede) && erroRede.Timeout():
		motivo = "network_timeout"

	case errors.Is(err, io.EOF),
		errors.Is(err, io.ErrUnexpectedEOF):
		motivo = "unexpected_eof"

	case errors.As(err, &erroRede):
		motivo = "network_error"
	}

	causa := err

	for errors.Unwrap(causa) != nil {
		causa = errors.Unwrap(causa)
	}

	log.Printf(
		"[OPORTUNIDADES] falha na listagem | tipo=%s | pagina=%d | limite=%d | duracao=%s | etapa=%s | motivo=%s | sqlstate=%s | erro_tipo=%T",
		filtros.Tipo,
		filtros.Pagina,
		filtros.Limite,
		duracao,
		etapa,
		motivo,
		sqlstate,
		causa,
	)
}

func tratarConsultaCancelada(c *gin.Context, err error) bool {
	if !errors.Is(err, context.Canceled) ||
		!errors.Is(c.Request.Context().Err(), context.Canceled) {
		return false
	}

	log.Printf(
		"[CANCELAMENTO] consulta interrompida | metodo=%s | rota=%s | motivo=context_canceled",
		c.Request.Method,
		c.FullPath(),
	)

	c.AbortWithStatus(499)

	return true
}
