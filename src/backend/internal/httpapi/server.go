package httpapi

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

func NewServer(port string) *http.Server {
	router := gin.Default()
	router.GET("/health", health)

	return &http.Server{
		Addr:              ":" + port,
		Handler:           router,
		ReadHeaderTimeout: 5 * time.Second,
	}
}

func health(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}
