package httpapi

import (
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/gin-gonic/gin"
)

// ServicoPerfilHTTP reúne as operações exigidas
// pelos handlers de consulta e edição.
type ServicoPerfilHTTP interface {
	ConsultorPerfil
	AtualizadorPerfil
}

// RegisterPerfilRoutes registra os endpoints protegidos.
func RegisterPerfilRoutes(
	router *gin.Engine,
	verificador auth.Verifier,
	servico ServicoPerfilHTTP,
) {
	if router == nil || verificador == nil || servico == nil {
		panic("roteador, verificador e serviço de perfil são obrigatórios")
	}

	protegidas := ProtectedRoutes(
		router,
		Authenticate(verificador),
	)

	protegidas.GET("/usuarios/me", GetMeuPerfil(servico))
	protegidas.PATCH("/usuarios/me", PatchMeuPerfil(servico))
}
