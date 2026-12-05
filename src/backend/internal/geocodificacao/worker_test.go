package geocodificacao

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestConfiguracaoExplicita(t *testing.T) {
	if c, err := NovoCliente("", ""); err != nil || c != nil {
		t.Fatal("vazio deve desativar")
	}
	for _, u := range []string{"http://localhost", "https://user:senha@example.org", "https://example.org?q=segredo", "https://example.org#token", "sem-url"} {
		if _, err := NovoCliente(u, ""); err == nil {
			t.Fatalf("URL insegura: %s", u)
		}
	}
	if _, err := NovoCliente("https://geocoder.example.org/resolve", "token"); err != nil {
		t.Fatal(err)
	}
}
func TestRespostaGeocodificador(t *testing.T) {
	for _, tc := range []struct {
		body   string
		status int
		ok     bool
	}{
		{`{"latitude":-19.9,"longitude":-43.9}`, 200, true},
		{`{"latitude":0,"longitude":0}`, 200, true},
		{`{"latitude":91,"longitude":0}`, 200, false},
		{`{"latitude":0,"longitude":181}`, 200, false},
		{`{"latitude":0}`, 200, false},
		{`{"latitude":null,"longitude":0}`, 200, false},
		{`não-json`, 200, false},
		{`endereço privado no erro`, 503, false},
	} {
		t.Run(tc.body, func(t *testing.T) {
			s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if r.Method != "POST" || r.Header.Get("Authorization") != "Bearer somente-backend" {
					t.Error("requisição incorreta")
				}
				w.WriteHeader(tc.status)
				fmt.Fprint(w, tc.body)
			}))
			defer s.Close()
			c := Cliente{URL: s.URL, Token: "somente-backend", HTTP: s.Client()}
			_, err := c.Resolver(context.Background(), Endereco{Cidade: "Cidade", Pais: "BR"})
			if (err == nil) != tc.ok {
				t.Fatalf("resultado: %v", err)
			}
			if err != nil && err.Error() == tc.body {
				t.Fatal("erro externo vazou")
			}
		})
	}
}
