package httpapi

import (
	"net/http"
	"time"
)

// NewServer mantém o comportamento anterior.
// Os testes e os demais consumidores continuam compatíveis.

func NewServer(
	port string,
	database, authService healthPinger,
) *http.Server {
	return NewServerWithHandler(
		port,
		NewRouter(database, authService),
	)
}

// NewServerWithHandler recebe um roteador já configurado.
func NewServerWithHandler(
	port string,
	handler http.Handler,
) *http.Server {
	if handler == nil {
		panic("handler HTTP é obrigatório")
	}

	return &http.Server{
		Addr:              ":" + port,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
	}
}
