package httpapi

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net"
	"net/http"
	"sync"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgconn"
)

type healthPinger interface {
	Ping(context.Context) error
}

type healthComponent struct {
	Status string `json:"status"`
	Reason string `json:"reason,omitempty"`
}

type healthResponse struct {
	Status     string                     `json:"status"`
	Components map[string]healthComponent `json:"components"`
	Error      *errorDetail               `json:"error,omitempty"`
}

func NewRouter(database, authService healthPinger) *gin.Engine {
	if database == nil || authService == nil {
		panic("database and auth service are required for the health route")
	}
	router := gin.New()
	router.Use(gin.LoggerWithFormatter(func(p gin.LogFormatterParams) string {
		path := p.Request.URL.Path
		return fmt.Sprintf("%s %s %d %s\n", p.Method, path, p.StatusCode, p.Latency)
	}), recoverErrors())
	router.NoRoute(func(c *gin.Context) {
		WriteError(c, http.StatusNotFound, "NOT_FOUND", "Recurso não encontrado.", nil)
	})
	public := router.Group("/")
	public.GET("/health", health(database, authService))
	return router
}

// ProtectedRoutes creates a group for endpoints that require authentication.
// Callers must provide the authentication middleware before registering handlers.
func ProtectedRoutes(router *gin.Engine, authenticate gin.HandlerFunc) *gin.RouterGroup {
	if authenticate == nil {
		panic("authentication middleware is required for protected routes")
	}
	return router.Group("/", authenticate)
}

func health(database, authService healthPinger) gin.HandlerFunc {
	return func(c *gin.Context) {
		response := healthResponse{
			Status: "ok",
			Components: map[string]healthComponent{
				"api":           {Status: "running"},
				"configuration": {Status: "loaded"},
				"database_pool": {Status: "initialized"},
				"supabase_auth": {Status: "connected"},
				"postgresql":    {Status: "connected"},
			},
		}
		ctx, cancel := context.WithTimeout(c.Request.Context(), 3*time.Second)
		defer cancel()
		var databaseErr, authErr error
		var checks sync.WaitGroup
		checks.Add(2)
		go func() {
			defer checks.Done()
			databaseErr = database.Ping(ctx)
		}()
		go func() {
			defer checks.Done()
			authErr = authService.Ping(ctx)
		}()
		checks.Wait()

		if databaseErr != nil {
			reason, _ := databaseFailure(databaseErr)
			response.Status = "unavailable"
			response.Components["postgresql"] = healthComponent{Status: "unavailable", Reason: reason}
		}
		if authErr != nil {
			reason, _ := authFailure(authErr)
			response.Status = "unavailable"
			response.Components["supabase_auth"] = healthComponent{Status: "unavailable", Reason: reason}
		}
		if response.Status == "unavailable" {
			message := "PostgreSQL e Supabase Auth indisponíveis."
			if databaseErr == nil {
				_, message = authFailure(authErr)
			} else if authErr == nil {
				_, message = databaseFailure(databaseErr)
			}
			response.Error = &errorDetail{Code: "SERVICE_UNAVAILABLE", Message: message}
			c.JSON(http.StatusServiceUnavailable, response)
			return
		}
		c.JSON(http.StatusOK, response)
	}
}

func authFailure(err error) (reason, message string) {
	if errors.Is(err, context.DeadlineExceeded) {
		return "timeout", "Tempo esgotado ao consultar o Supabase Auth."
	}

	var networkError net.Error
	if errors.As(err, &networkError) && networkError.Timeout() {
		return "timeout", "Tempo esgotado ao consultar o Supabase Auth."
	}

	if errors.Is(err, auth.ErrInvalidAPIKey) {
		return "invalid_api_key", "Chave publicável do Supabase Auth rejeitada."
	}

	if errors.Is(err, auth.ErrAuthUnavailable) {
		return "service_unavailable", "Supabase Auth indisponível."
	}

	if errors.Is(err, auth.ErrUnexpectedAuthResponse) {
		return "unexpected_response", "Supabase Auth retornou uma resposta inesperada."
	}

	return "connection_failed", "Não foi possível consultar o Supabase Auth."
}

func databaseFailure(err error) (reason, message string) {
	if errors.Is(err, context.DeadlineExceeded) {
		return "timeout", "Tempo esgotado ao conectar ao PostgreSQL."
	}
	var databaseError *pgconn.PgError
	if errors.As(err, &databaseError) {
		switch databaseError.Code {
		case "28P01", "28000":
			return "authentication_failed", "Credenciais do PostgreSQL rejeitadas."
		case "3D000":
			return "database_not_found", "Banco de dados PostgreSQL não encontrado."
		}
	}
	var networkError net.Error
	if errors.As(err, &networkError) && networkError.Timeout() {
		return "timeout", "Tempo esgotado ao conectar ao PostgreSQL."
	}
	return "connection_failed", "Não foi possível conectar ao PostgreSQL."
}

func recoverErrors() gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if recovered := recover(); recovered != nil {
				log.Print("falha interna ao processar requisição HTTP")
				WriteError(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Erro interno do servidor.", nil)
			}
		}()
		c.Next()
	}
}
