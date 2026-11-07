package httpapi

import (
	"net/http"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/usuarios"
)

func NewServer(port string, database, authService healthPinger, verifier auth.Verifier, cadastro usuarios.Repositorio) *http.Server {
	router := NewRouter(database, authService)
	RegisterPerfilRoutes(router, verifier, cadastro)

	return &http.Server{
		Addr:              ":" + port,
		Handler:           router,
		ReadHeaderTimeout: 5 * time.Second,
	}
}
