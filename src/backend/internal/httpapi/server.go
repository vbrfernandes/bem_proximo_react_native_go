package httpapi

import (
	"net/http"
	"time"
)

func NewServer(port string, database, authService healthPinger) *http.Server {
	return &http.Server{
		Addr:              ":" + port,
		Handler:           NewRouter(database, authService),
		ReadHeaderTimeout: 5 * time.Second,
	}
}
