package httpapi

import (
	"context"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

type databasePinger interface {
	Ping(context.Context) error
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
		ctx, cancel := context.WithTimeout(c.Request.Context(), 3*time.Second)
		defer cancel()
		if err := database.Ping(ctx); err != nil {
			WriteError(c, http.StatusServiceUnavailable, "SERVICE_UNAVAILABLE", "Serviço indisponível.", nil)
			return
		}
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	}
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
