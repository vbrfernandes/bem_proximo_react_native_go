package httpapi

import (
	"net/http"
	"time"
)

func NewServer(port string, database databasePinger) *http.Server {
	return &http.Server{
		Addr:              ":" + port,
		Handler:           NewRouter(database),
		ReadHeaderTimeout: 5 * time.Second,
	}
}
