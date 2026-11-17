package httpapi

import (
 "context"
 "errors"
 "net/http"
 "strconv"
 "strings"

 "github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
 "github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/oportunidades"
 "github.com/gin-gonic/gin"
 "regexp"
)

type ConsultorOportunidades interface {
 Listar(context.Context,oportunidades.Filtros)(oportunidades.Pagina,error)
 Detalhar(context.Context,string,string)(oportunidades.Oportunidade,error)
}

func RegisterOportunidadesRoutes(router *gin.Engine,verificador auth.Verifier,consulta ConsultorOportunidades) {
 if router==nil || verificador==nil || consulta==nil {panic("dependências das oportunidades obrigatórias")}
 group:=ProtectedRoutes(router,Authenticate(verificador))
 group.GET("/oportunidades",func(c *gin.Context){
  f,ok:=lerFiltros(c)
  if !ok{return}
  dados,err:=consulta.Listar(c.Request.Context(),f)
  if err!=nil {WriteError(c,http.StatusInternalServerError,"INTERNAL_ERROR","Não foi possível consultar oportunidades.",nil);return}
  c.JSON(http.StatusOK,dados)
 })
 group.GET("/oportunidades/:tipo/:id",func(c *gin.Context){
  tipo:=c.Param("tipo")
  if !tipoValido(tipo) {WriteError(c,422,"VALIDATION_ERROR","Tipo de oportunidade inválido.",nil);return}
  id:=c.Param("id")
  if !uuidValido.MatchString(id) {WriteError(c,422,"VALIDATION_ERROR","Identificador inválido.",nil);return}
  dado,err:=consulta.Detalhar(c.Request.Context(),id,tipo)
  if errors.Is(err,oportunidades.ErrNaoEncontrada){WriteError(c,404,"NOT_FOUND","Oportunidade não encontrada.",nil);return}
  if err!=nil {WriteError(c,500,"INTERNAL_ERROR","Não foi possível consultar a oportunidade.",nil);return}
  c.JSON(http.StatusOK,dado)
 })
}

var uuidValido = regexp.MustCompile(`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}package httpapi

import (
 "context"
 "errors"
 "net/http"
 "strconv"
 "strings"

 "github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
 "github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/oportunidades"
 "github.com/gin-gonic/gin"
 "regexp"
)

type ConsultorOportunidades interface {
 Listar(context.Context,oportunidades.Filtros)(oportunidades.Pagina,error)
 Detalhar(context.Context,string,string)(oportunidades.Oportunidade,error)
}

func RegisterOportunidadesRoutes(router *gin.Engine,verificador auth.Verifier,consulta ConsultorOportunidades) {
 if router==nil || verificador==nil || consulta==nil {panic("dependências das oportunidades obrigatórias")}
 group:=ProtectedRoutes(router,Authenticate(verificador))
 group.GET("/oportunidades",func(c *gin.Context){
  f,ok:=lerFiltros(c)
  if !ok{return}
  dados,err:=consulta.Listar(c.Request.Context(),f)
  if err!=nil {WriteError(c,http.StatusInternalServerError,"INTERNAL_ERROR","Não foi possível consultar oportunidades.",nil);return}
  c.JSON(http.StatusOK,dados)
 })
 group.GET("/oportunidades/:tipo/:id",func(c *gin.Context){
  tipo:=c.Param("tipo")
  if !tipoValido(tipo) {WriteError(c,422,"VALIDATION_ERROR","Tipo de oportunidade inválido.",nil);return}
  id:=c.Param("id")
  if !uuidValido.MatchString(id) {WriteError(c,422,"VALIDATION_ERROR","Identificador inválido.",nil);return}
  dado,err:=consulta.Detalhar(c.Request.Context(),id,tipo)
  if errors.Is(err,oportunidades.ErrNaoEncontrada){WriteError(c,404,"NOT_FOUND","Oportunidade não encontrada.",nil);return}
  if err!=nil {WriteError(c,500,"INTERNAL_ERROR","Não foi possível consultar a oportunidade.",nil);return}
  c.JSON(http.StatusOK,dado)
 })
}

)

func tipoValido(tipo string)bool{
 switch tipo{case "pedido","oferta","campanha","instituicao":return true}
 return false
}

func lerFiltros(c *gin.Context)(oportunidades.Filtros,bool){
 f:=oportunidades.Filtros{
  Tipo:strings.TrimSpace(c.DefaultQuery("tipo","")),
  Busca:strings.TrimSpace(c.DefaultQuery("busca","")),
  Ordem:c.DefaultQuery("ordem","recentes"),
  Pagina:1,
  Limite:20,
 }
 if f.Tipo!="" && !tipoValido(f.Tipo){
  WriteError(c,422,"VALIDATION_ERROR","Tipo inválido.",nil);return f,false
 }
 if f.Ordem!="recentes" && f.Ordem!="titulo"{
  WriteError(c,422,"VALIDATION_ERROR","Ordenação inválida.",nil);return f,false
 }
 if len([]rune(f.Busca))>120{
  WriteError(c,422,"VALIDATION_ERROR","Busca muito longa (máximo 120 caracteres).",nil);return f,false
 }
 if raw:=c.Query("pagina");raw!=""{
  p,err:=strconv.Atoi(raw)
  if err!=nil||p<1||p>10000{WriteError(c,422,"VALIDATION_ERROR","Página inválida.",nil);return f,false}
  f.Pagina=p
 }
 if raw:=c.Query("limite");raw!=""{
  l,err:=strconv.Atoi(raw)
  if err!=nil||l<1||l>50{WriteError(c,422,"VALIDATION_ERROR","Limite deve estar entre 1 e 50.",nil);return f,false}
  f.Limite=l
 }
 return f,true
}
