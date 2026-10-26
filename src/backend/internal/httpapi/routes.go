package httpapi

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

func NewRouter() *gin.Engine {
	router := gin.Default()
	public := router.Group("/")
	public.GET("/health", health)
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

func health(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}
