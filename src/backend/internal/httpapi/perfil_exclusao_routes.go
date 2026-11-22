package httpapi

import (
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/gin-gonic/gin"
)

// RegisterExclusaoRoutes registra a rota autenticada
// de exclusao de conta, separadamente das rotas da RF03-T01.
func RegisterExclusaoRoutes(
	router *gin.Engine,
	verificador auth.Verifier,
	excluidor ExcluidorConta,
) {
	if router == nil || verificador == nil || excluidor == nil {
		panic("roteador, verificador e excluidor sao obrigatorios")
	}

	protegidas := ProtectedRoutes(
		router,
		Authenticate(verificador),
	)

	protegidas.DELETE("/usuarios/me", DeleteMinhaConta(excluidor))
}
