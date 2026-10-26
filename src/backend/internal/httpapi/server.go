package httpapi

import (
	"net/http"
	"time"
)

func NewServer(port string) *http.Server {
	return &http.Server{
		Addr:              ":" + port,
		Handler:           NewRouter(),
		ReadHeaderTimeout: 5 * time.Second,
	}
}
