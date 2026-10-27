package validacao

import (
	"strings"
	"testing"
)

func TestValidarNomeCompleto(t *testing.T) {
	casos := []struct {
		nome     string
		esperado bool
	}{
		{"Ana Costa", true},
		{"Ana", false},
		{"   ", false},
		{"", false},
		{"Ana " + strings.Repeat("a", 150), false},
	}

	for _, caso := range casos {
		if got := ValidarNomeCompleto(caso.nome); got != caso.esperado {
			t.Errorf("ValidarNomeCompleto(%q) = %v, esperado %v", caso.nome, got, caso.esperado)
		}
	}
}

func TestValidarEmail(t *testing.T) {
	casos := []struct {
		nome     string
		email    string
		esperado bool
	}{
		{"valido", "ana@example.org", true},
		{"sem arroba", "ana.example.org", false},
		{"com espaco", "ana @example.org", false},
		{"exatamente 320", strings.Repeat("a", 315) + "@x.co", true},
		{"acima de 320", strings.Repeat("a", 316) + "@x.co", false},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			if got := ValidarEmail(caso.email); got != caso.esperado {
				t.Errorf("ValidarEmail(%q) = %v, esperado %v", caso.email, got, caso.esperado)
			}
		})
	}
}

func TestValidarTelefone(t *testing.T) {
	if !ValidarTelefone("+5531999998888") {
		t.Error("telefone válido foi rejeitado")
	}

	if ValidarTelefone(strings.Repeat("9", 21)) {
		t.Error("telefone acima de 20 caracteres foi aceito")
	}
}
