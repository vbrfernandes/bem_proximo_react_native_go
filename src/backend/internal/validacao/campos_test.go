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
		{"Ana " + strings.Repeat("a", 146), true},
		{"Ana " + strings.Repeat("a", 147), false},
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
	casos := []struct {
		nome     string
		telefone string
		esperado bool
	}{
		{"vazio (opcional)", "", true},
		{"com DDI", "+5531999998888", true},
		{"sem DDI", "31999998888", true},
		{"letras", "319999abcde", false},
		{"poucos digitos", "123", false},
		{"mais de 13 digitos", "+55319999988881", false},
		{"acima de 20 caracteres", strings.Repeat("9", 21), false},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			if got := ValidarTelefone(caso.telefone); got != caso.esperado {
				t.Errorf("ValidarTelefone(%q) = %v, esperado %v", caso.telefone, got, caso.esperado)
			}
		})
	}
}

func TestValidarTextoLimites(t *testing.T) {
	casos := []struct {
		nome     string
		valor    string
		maximo   int
		esperado bool
	}{
		{"razão social exatamente 200", strings.Repeat("a", 200), LimiteRazaoSocial, true},
		{"razão social 201", strings.Repeat("a", 201), LimiteRazaoSocial, false},
		{"nome fantasia exatamente 200", strings.Repeat("a", 200), LimiteNomeFantasia, true},
		{"nome fantasia 201", strings.Repeat("a", 201), LimiteNomeFantasia, false},
		{"vazio", "", LimiteNomeFantasia, false},
		{"só espaços", "   ", LimiteRazaoSocial, false},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			if got := ValidarTexto(caso.valor, caso.maximo); got != caso.esperado {
				t.Errorf("ValidarTexto(len=%d, %d) = %v, esperado %v", len(caso.valor), caso.maximo, got, caso.esperado)
			}
		})
	}
}
