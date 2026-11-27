package publicacoes

import (
	"errors"
	"strings"
	"testing"
	"time"
)

const (
	idValido        = "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed"
	categoriaValida = "c0a7e0a1-0000-4000-8000-000000000001"
)

// 15/06/2027 ao meio-dia em Brasília.
var agoraTeste = time.Date(2027, 6, 15, 12, 0, 0, 0, fusoBrasilia)

func decodificar(t *testing.T, corpo string) (NovaPublicacao, map[string]string) {
	t.Helper()
	nova, err := DecodificarCriacao([]byte(corpo), agoraTeste)
	if err == nil {
		return nova, nil
	}
	var erroCampos *ErroValidacao
	if !errors.As(err, &erroCampos) {
		t.Fatalf("esperava ErroValidacao, veio %v", err)
	}
	return NovaPublicacao{}, erroCampos.Campos
}

func TestNecessidadeValida(t *testing.T) {
	nova, erros := decodificar(t, `{
		"id": "1B9D6BCD-BBFD-4B2D-9B5D-AB8DFBBD4BED",
		"tipo": "necessidade",
		"titulo": "  Cesta   básica para família ",
		"descricao": "Precisamos de alimentos para o mês.",
		"endereco_id": null,
		"recorrente": true,
		"itens": [{"categoria_id": "`+categoriaValida+`", "nome": "  arroz  integral ",
			"quantidade": 10, "unidade": "kg", "prioridade": "alta"}]
	}`)
	if erros != nil {
		t.Fatalf("não esperava erros: %v", erros)
	}
	if nova.ID != idValido || nova.Tipo != TipoNecessidade || !nova.Recorrente {
		t.Fatalf("campos básicos incorretos: %+v", nova)
	}
	if nova.Titulo != "Cesta básica para família" {
		t.Fatalf("título não normalizado: %q", nova.Titulo)
	}
	if nova.EnderecoID != nil {
		t.Fatalf("endereço null deveria virar nil")
	}
	item := nova.Itens[0]
	if item.Nome != "arroz integral" || item.Quantidade != 10 || *item.Prioridade != "ALTA" {
		t.Fatalf("item incorreto: %+v", item)
	}
}

func TestCamposObrigatorios(t *testing.T) {
	_, erros := decodificar(t, `{}`)
	for _, campo := range []string{"id", "tipo", "titulo", "descricao", "itens"} {
		if erros[campo] == "" {
			t.Errorf("faltou erro em %s: %v", campo, erros)
		}
	}
}

func TestJSONInvalido(t *testing.T) {
	for _, corpo := range []string{``, `[]`, `{"a":1}{}`, `{`} {
		if _, err := DecodificarCriacao([]byte(corpo), agoraTeste); !errors.Is(err, ErrJSONInvalido) {
			t.Errorf("%q: esperava ErrJSONInvalido, veio %v", corpo, err)
		}
	}
}

func base(tipo, extra, itens string) string {
	if itens == "" {
		itens = `[{"categoria_id":"` + categoriaValida + `","nome":"Arroz","quantidade":1,"unidade":"kg"}]`
	}
	return `{"id":"` + idValido + `","tipo":"` + tipo + `","titulo":"Título válido",
		"descricao":"Descrição com tamanho suficiente.","itens":` + itens + extra + `}`
}

func TestPrioridadeObrigatoriaNaNecessidade(t *testing.T) {
	_, erros := decodificar(t, base("NECESSIDADE", "", ""))
	if erros["itens[0].prioridade"] == "" {
		t.Fatalf("esperava erro de prioridade: %v", erros)
	}
}

func TestCamposDeOutroTipoSaoRecusados(t *testing.T) {
	_, erros := decodificar(t, base("OFERTA", `,"recorrente":true,"inexistente":1`, ""))
	if erros["recorrente"] == "" || erros["inexistente"] == "" {
		t.Fatalf("esperava recusar campos: %v", erros)
	}
	_, erros = decodificar(t, base("OFERTA", "",
		`[{"categoria_id":"`+categoriaValida+`","nome":"Arroz","quantidade":1,"unidade":"kg","prioridade":"ALTA"}]`))
	if erros["itens[0].prioridade"] == "" {
		t.Fatalf("oferta não tem prioridade: %v", erros)
	}
}

func TestOfertaComCondicaoEValidade(t *testing.T) {
	nova, erros := decodificar(t, base("OFERTA", `,"validade":"2027-06-15"`,
		`[{"categoria_id":"`+categoriaValida+`","nome":"Casaco","quantidade":2,"unidade":"peça",
		"condicao":"seminovo","tamanho":"M"}]`))
	if erros != nil {
		t.Fatalf("não esperava erros: %v", erros)
	}
	if nova.Validade == nil || nova.Validade.In(fusoBrasilia).Format("2006-01-02 15:04:05") != "2027-06-15 23:59:59" {
		t.Fatalf("validade deveria ir até o fim do dia: %v", nova.Validade)
	}
	if *nova.Itens[0].Condicao != "SEMINOVO" || *nova.Itens[0].Tamanho != "M" {
		t.Fatalf("item incorreto: %+v", nova.Itens[0])
	}

	_, erros = decodificar(t, base("OFERTA", `,"validade":"2027-06-14"`, ""))
	if erros["validade"] == "" {
		t.Fatalf("validade no passado deveria falhar: %v", erros)
	}
}

func TestCampanha(t *testing.T) {
	nova, erros := decodificar(t, base("CAMPANHA",
		`,"inicio":"2027-06-01","fim":"2027-07-01","forma_entrega":"Retirada no ponto de coleta"`, ""))
	if erros != nil {
		t.Fatalf("não esperava erros: %v", erros)
	}
	if nova.Inicio != "2027-06-01" || nova.Fim != "2027-07-01" {
		t.Fatalf("datas incorretas: %+v", nova)
	}

	casos := map[string]string{
		`,"inicio":"2027-07-01","fim":"2027-06-20","forma_entrega":"x"`: "fim",
		`,"inicio":"2027-05-01","fim":"2027-06-14","forma_entrega":"x"`: "fim",
		`,"inicio":"2027-06-01","fim":"2028-07-01","forma_entrega":"x"`: "fim",
		`,"inicio":"2027-02-30","fim":"2027-07-01","forma_entrega":"x"`: "inicio",
		`,"inicio":"2027-06-01","fim":"2027-07-01"`:                     "forma_entrega",
	}
	for extra, campo := range casos {
		_, erros := decodificar(t, base("CAMPANHA", extra, ""))
		if erros[campo] == "" {
			t.Errorf("%s: esperava erro em %s, veio %v", extra, campo, erros)
		}
	}
}

func TestItens(t *testing.T) {
	casos := map[string]string{
		`[]`: "itens",
		`[{"categoria_id":"x","nome":"Arroz","quantidade":1,"unidade":"kg"}]`:                             "itens[0].categoria_id",
		`[{"categoria_id":"` + categoriaValida + `","nome":"A","quantidade":1,"unidade":"kg"}]`:           "itens[0].nome",
		`[{"categoria_id":"` + categoriaValida + `","nome":"Arroz","quantidade":0,"unidade":"kg"}]`:       "itens[0].quantidade",
		`[{"categoria_id":"` + categoriaValida + `","nome":"Arroz","quantidade":1.5,"unidade":"kg"}]`:     "itens[0].quantidade",
		`[{"categoria_id":"` + categoriaValida + `","nome":"Arroz","quantidade":10000,"unidade":"kg"}]`:   "itens[0].quantidade",
		`[{"categoria_id":"` + categoriaValida + `","nome":"Arroz","quantidade":1}]`:                      "itens[0].unidade",
		`[{"categoria_id":"` + categoriaValida + `","nome":"Arroz","quantidade":1,"unidade":"kg","x":1}]`: "itens[0].x",
		`[{"categoria_id":"` + categoriaValida + `","nome":"Arroz","quantidade":1,"unidade":"kg"},
		  {"categoria_id":"` + categoriaValida + `","nome":" ARROZ ","quantidade":2,"unidade":"kg"}]`: "itens[1].nome",
	}
	for itens, campo := range casos {
		_, erros := decodificar(t, base("OFERTA", "", itens))
		if erros[campo] == "" {
			t.Errorf("%s: esperava erro em %s, veio %v", itens, campo, erros)
		}
	}

	muitos := make([]string, ItensMax+1)
	for i := range muitos {
		muitos[i] = `{"categoria_id":"` + categoriaValida + `","nome":"Item ` + strings.Repeat("x", i+1) +
			`","quantidade":1,"unidade":"un."}`
	}
	_, erros := decodificar(t, base("OFERTA", "", "["+strings.Join(muitos, ",")+"]"))
	if erros["itens"] == "" {
		t.Fatalf("esperava limite de itens: %v", erros)
	}
}

func TestLimitesDeTexto(t *testing.T) {
	corpo := `{"id":"` + idValido + `","tipo":"OFERTA","titulo":"abc","descricao":"curta",
		"endereco_id":"nao-e-uuid","itens":[{"categoria_id":"` + categoriaValida + `","nome":"Arroz","quantidade":1,"unidade":"kg"}]}`
	_, erros := decodificar(t, corpo)
	for _, campo := range []string{"titulo", "descricao", "endereco_id"} {
		if erros[campo] == "" {
			t.Errorf("faltou erro em %s: %v", campo, erros)
		}
	}

	longo := strings.Repeat("a", TituloMax+1)
	_, erros = decodificar(t, strings.Replace(base("OFERTA", "", ""), "Título válido", longo, 1))
	if erros["titulo"] == "" {
		t.Fatalf("título longo deveria falhar: %v", erros)
	}
}
