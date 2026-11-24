package httpapi

import (
 "context"
 "errors"
 "net/http"
 "net/http/httptest"
 "testing"

 "github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
 "github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/oportunidades"
 "github.com/gin-gonic/gin"
)

type fakeConsultaDetalhe struct { erro error }
func (f fakeConsultaDetalhe) Listar(_ context.Context, _ oportunidades.Filtros) (oportunidades.Pagina,error) {
 return oportunidades.Pagina{Dados:[]oportunidades.Oportunidade{}},nil
}
func (f fakeConsultaDetalhe) Detalhar(_ context.Context, id,tipo string) (oportunidades.Oportunidade,error) {
 if f.erro!=nil {return oportunidades.Oportunidade{},f.erro}
 return oportunidades.Oportunidade{ID:id,Tipo:tipo,Titulo:"Pedido de teste",Itens:[]oportunidades.Item{}},nil
}

func TestDetalheOportunidadesHTTP(t *testing.T) {
 gin.SetMode(gin.TestMode)
 id:="550e8400-e29b-41d4-a716-446655440001"
 cases:=[]struct{name, rota string; token bool; erro error; status int}{
  {"valido","/oportunidades/pedido/"+id,true,nil,200},
  {"instituicao preservada","/oportunidades/instituicao/"+id,true,nil,200},
  {"inexistente","/oportunidades/pedido/"+id,true,oportunidades.ErrNaoEncontrada,404},
  {"erro banco","/oportunidades/pedido/"+id,true,errors.New("erro interno"),500},
  {"tipo invalido","/oportunidades/qualquer/"+id,true,nil,422},
  {"uuid invalido","/oportunidades/pedido/123",true,nil,422},
  {"sem sessao","/oportunidades/pedido/"+id,false,nil,401},
 }
 for _,tc:=range cases {
  t.Run(tc.name,func(t *testing.T){
   router:=gin.New()
   RegisterOportunidadesRoutes(router,&fakeVerifier{identity:auth.Identity{UserID:id}},fakeConsultaDetalhe{erro:tc.erro})
   request:=httptest.NewRequest(http.MethodGet,tc.rota,nil)
   if tc.token {request.Header.Set("Authorization","Bearer token-valido")}
   response:=httptest.NewRecorder()
   router.ServeHTTP(response,request)
   if response.Code!=tc.status {
    t.Fatalf("status %d, esperado %d: %s",response.Code,tc.status,response.Body.String())
   }
  })
 }
}
