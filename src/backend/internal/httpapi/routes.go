package httpapi

import (
	"context"
	"errors"
	"log"
	"net"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgconn"
)

type databasePinger interface {
	Ping(context.Context) error
}

type healthComponent struct {
	Status string `json:"status"`
	Note   string `json:"note,omitempty"`
	Reason string `json:"reason,omitempty"`
}

type healthResponse struct {
	Status     string                     `json:"status"`
	Components map[string]healthComponent `json:"components"`
	Error      *errorDetail               `json:"error,omitempty"`
}

func NewRouter(database databasePinger) *gin.Engine {
	if database == nil {
		panic("database is required for the health route")
	}
	router := gin.New()
	router.Use(gin.Logger(), recoverErrors())
	router.NoRoute(func(c *gin.Context) {
		WriteError(c, http.StatusNotFound, "NOT_FOUND", "Recurso não encontrado.", nil)
	})
	public := router.Group("/")
	public.GET("/health", health(database))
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

func health(database databasePinger) gin.HandlerFunc {
	return func(c *gin.Context) {
		response := healthResponse{
			Status: "ok",
			Components: map[string]healthComponent{
				"api":           {Status: "running"},
				"configuration": {Status: "loaded"},
				"database_pool": {Status: "initialized"},
				"supabase_auth": {Status: "configured", Note: "connectivity_not_checked"},
				"postgresql":    {Status: "connected"},
			},
		}
		ctx, cancel := context.WithTimeout(c.Request.Context(), 3*time.Second)
		defer cancel()
		if err := database.Ping(ctx); err != nil {
			reason, message := databaseFailure(err)
			response.Status = "unavailable"
			response.Components["postgresql"] = healthComponent{Status: "unavailable", Reason: reason}
			response.Error = &errorDetail{Code: "SERVICE_UNAVAILABLE", Message: message}
			c.JSON(http.StatusServiceUnavailable, response)
			return
		}
		c.JSON(http.StatusOK, response)
	}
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
