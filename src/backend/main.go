package main

import (
	"net/http"
	"os"

	"github.com/gin-gonic/gin"
)

func main() {
	supabaseURL := os.Getenv("SUPABASE_URL")
	supabasePublishableKey := os.Getenv("SUPABASE_PUBLISHABLE_KEY")

	if supabaseURL == "" || supabasePublishableKey == "" {
		panic("SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY must be set in the environment variables")
	}

	router := gin.Default()

	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status": "ok",
		})
	})

	router.Run(":8080")
}
