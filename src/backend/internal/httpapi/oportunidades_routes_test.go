package httpapi

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestValidacaoFiltrosOportunidades(t *testing.T) {
	gin.SetMode(gin.TestMode)
	casos := []struct {
		nome, query string
		valido      bool
	}{
		{"padrao", "", true},
		{"geografia", "?latitude=-19.9&longitude=-43.9&ordem=proximidade&distancia_maxima=200000&mapa=true", true},
		{"nan", "?latitude=NaN&longitude=1", false},
		{"infinito", "?latitude=1&longitude=Inf", false},
		{"latitude excedida", "?latitude=91&longitude=1", false},
		{"longitude ausente", "?latitude=0", false},
		{"raio invalido", "?latitude=0&longitude=0&distancia_maxima=200001", false},
		{"mapa invalido", "?mapa=qualquer", false},
		{"tipo pedido", "?tipo=pedido&pagina=2&limite=50&ordem=titulo", true},
		{"instituicao", "?tipo=instituicao", true},
		{"filtros combinados", "?tipo=pedido&categoria=Vestu%C3%A1rio&prioridade=ALTA&localizacao=Centro&ordem=prioridade&pagina=2&limite=10", true},
		{"prioridade urgente", "?prioridade=URGENTE", true},
		{"prioridade invalida", "?prioridade=critica", false},
		{"distancia indisponivel", "?distancia_maxima=5", false},
		{"tipo desconhecido", "?tipo=qualquer", false},
		{"limite acima", "?limite=51", false},
		{"pagina zero", "?pagina=0", false},
		{"pagina negativa", "?pagina=-1", false},
		{"ordenacao nao suportada", "?ordem=proximidade", false},
		{"limite nao numerico", "?limite=abc", false},
	}
	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			w := httptest.NewRecorder()
			c, _ := gin.CreateTestContext(w)
			c.Request = httptest.NewRequest(http.MethodGet, "/oportunidades"+caso.query, nil)
			filtros, ok := lerFiltros(c)
			if ok != caso.valido {
				t.Fatalf("valido=%v, esperado %v", ok, caso.valido)
			}
			if ok && (filtros.Pagina < 1 || filtros.Limite < 1) {
				t.Fatalf("filtros invalidos: %+v", filtros)
			}
			if !ok && w.Code != http.StatusUnprocessableEntity {
				t.Fatalf("status=%d", w.Code)
			}
		})
	}
}

func TestTiposOportunidadesPermitidos(t *testing.T) {
	for _, tipo := range []string{"pedido", "oferta", "campanha", "instituicao"} {
		if !tipoValido(tipo) {
			t.Errorf("tipo rejeitado: %s", tipo)
		}
	}
	for _, tipo := range []string{"", "admin", "PENDENTE"} {
		if tipoValido(tipo) {
			t.Errorf("tipo inesperado: %s", tipo)
		}
	}
}
