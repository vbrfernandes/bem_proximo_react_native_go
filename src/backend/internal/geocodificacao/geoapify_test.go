package geocodificacao

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

const resultadoGeoapify = `{"results":[{"lat":-19.919,"lon":-43.938,"result_type":"amenity","country_code":"br","housenumber":"1212","rank":{"confidence":1,"confidence_building_level":1,"match_type":"inner_part"}}]}`

func TestConfiguracaoGeoapify(t *testing.T) {
	c, err := NovoClienteConfigurado("", "", " segredo ", "")
	if err != nil || !c.geoapify || c.Token != "segredo" || c.limiteDiario != 2500 {
		t.Fatal("configuração Geoapify incorreta")
	}
	if c.HTTP.CheckRedirect(&http.Request{}, nil) != http.ErrUseLastResponse {
		t.Fatal("redirecionamentos devem ser recusados")
	}
	for _, raw := range []string{"0", "-1", "abc", "10000001"} {
		if _, err := NovoClienteConfigurado("", "", "segredo", raw); err == nil {
			t.Errorf("limite inválido aceito: %s", raw)
		}
	}
	if _, err := NovoClienteConfigurado("https://gateway.example.org", "", "segredo", ""); err == nil {
		t.Fatal("duas configurações ativas")
	}
	if c, err := NovoClienteConfigurado("https://gateway.example.org", "token", "", ""); err != nil || c.geoapify {
		t.Fatal("gateway deve continuar disponível")
	}
	if c, err := NovoClienteConfigurado("", "", "", ""); err != nil || c != nil {
		t.Fatal("sem credenciais deve desativar")
	}
}

func TestGeoapifyHTTP(t *testing.T) {
	for _, tc := range []struct {
		nome, body string
		status     int
		ok         bool
	}{
		{"estabelecimento com endereço preciso", resultadoGeoapify, 200, true},
		{"prédio", strings.ReplaceAll(resultadoGeoapify, "amenity", "building"), 200, true},
		{"centro de CEP", strings.ReplaceAll(resultadoGeoapify, "amenity", "postcode"), 200, false},
		{"centro da cidade", strings.ReplaceAll(resultadoGeoapify, "amenity", "city"), 200, false},
		{"número diferente", strings.ReplaceAll(resultadoGeoapify, `"housenumber":"1212"`, `"housenumber":"1213"`), 200, false},
		{"outro país", strings.ReplaceAll(resultadoGeoapify, `"country_code":"br"`, `"country_code":"us"`), 200, false},
		{"baixa confiança", strings.ReplaceAll(resultadoGeoapify, `"confidence":1`, `"confidence":0.4`), 200, false},
		{"prédio não confirmado", strings.ReplaceAll(resultadoGeoapify, `"confidence_building_level":1`, `"confidence_building_level":0`), 200, false},
		{"coordenada fora do intervalo", strings.ReplaceAll(resultadoGeoapify, `"lat":-19.919`, `"lat":91`), 200, false},
		{"latitude ausente", strings.ReplaceAll(resultadoGeoapify, `"lat":-19.919,`, ``), 200, false},
		{"sem resultado", `{"results":[]}`, 200, false},
		{"corpo inválido", `erro interno com segredo`, 200, false},
		{"resposta muito grande", resultadoGeoapify + strings.Repeat(" ", 33000), 200, false},
		{"chave recusada", "segredo", 401, false},
		{"restrição de chave", "segredo", 403, false},
		{"limite remoto", "segredo", 429, false},
		{"indisponível", "segredo", 503, false},
	} {
		t.Run(tc.nome, func(t *testing.T) {
			srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				q := r.URL.Query()
				if r.Method != "GET" || q.Get("apiKey") != "segredo" || q.Get("filter") != "countrycode:br" || q.Get("format") != "json" || q.Get("limit") != "1" || q.Get("lang") != "pt" || !strings.Contains(q.Get("text"), "Avenida Afonso Pena 1212") {
					t.Error("requisição Geoapify incorreta")
				}
				if r.Header.Get("Authorization") != "" {
					t.Error("chave não deve ser enviada como token do gateway")
				}
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(tc.status)
				fmt.Fprint(w, tc.body)
			}))
			defer srv.Close()
			c, _ := NovoClienteConfigurado("", "", "segredo", "")
			c.URL = srv.URL
			c.HTTP = srv.Client()
			p, err := c.Resolver(context.Background(), Endereco{Logradouro: "Avenida Afonso Pena", Numero: "1212", Bairro: "Centro", Cidade: "Belo Horizonte", Estado: "MG", Pais: "BR"})
			if (err == nil) != tc.ok {
				t.Fatalf("resultado inesperado: %v", err)
			}
			if tc.ok && (*p.Latitude != -19.919 || *p.Longitude != -43.938) {
				t.Fatal("coordenadas alteradas")
			}
			if err != nil && strings.Contains(err.Error(), "segredo") {
				t.Fatal("credencial exposta no erro")
			}
		})
	}
}
