package httpapi

import (
 "net/http"
 "net/http/httptest"
 "testing"

 "github.com/gin-gonic/gin"
)

func TestValidacaoFiltrosOportunidades(t *testing.T){
 gin.SetMode(gin.TestMode)
 casos:=[]struct{
  nome,query string
  valido bool
 }{
  {"padrao","",true},
  {"tipo pedido","?tipo=pedido&pagina=2&limite=50&ordem=titulo",true},
  {"instituicao","?tipo=instituicao",true},
  {"tipo desconhecido","?tipo=qualquer",false},
  {"limite acima","?limite=51",false},
  {"pagina zero","?pagina=0",false},
  {"pagina negativa","?pagina=-1",false},
  {"ordenacao nao suportada","?ordem=proximidade",false},
  {"limite nao numerico","?limite=abc",false},
 }
 for _,caso:=range casos{
  t.Run(caso.nome,func(t *testing.T){
   w:=httptest.NewRecorder()
   c,_:=gin.CreateTestContext(w)
   c.Request=httptest.NewRequest(http.MethodGet,"/oportunidades"+caso.query,nil)
   filtros,ok:=lerFiltros(c)
   if ok!=caso.valido{t.Fatalf("valido=%v, esperado %v",ok,caso.valido)}
   if ok && (filtros.Pagina<1||filtros.Limite<1){t.Fatalf("filtros invalidos: %+v",filtros)}
   if !ok && w.Code!=http.StatusUnprocessableEntity {t.Fatalf("status=%d",w.Code)}
  })
 }
}

func TestTiposOportunidadesPermitidos(t *testing.T){
 for _,tipo:=range []string{"pedido","oferta","campanha","instituicao"}{
  if !tipoValido(tipo){t.Errorf("tipo rejeitado: %s",tipo)}
 }
 for _,tipo:=range []string{"","admin","PENDENTE"}{
  if tipoValido(tipo){t.Errorf("tipo inesperado: %s",tipo)}
 }
}
