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

func TestValidarEndereco(t *testing.T) {
	complemento := "Apto 202"
	valido := Endereco{
		CEP:         "30140071",
		Logradouro:  "Rua dos Timbiras",
		Numero:      "120",
		Bairro:      "Funcionários",
		Cidade:      "Belo Horizonte",
		Estado:      "MG",
		Complemento: &complemento,
	}

	if erros := ValidarEndereco(valido); len(erros) != 0 {
		t.Fatalf("endereço válido retornou erros: %v", erros)
	}

	semComplemento := valido
	semComplemento.Complemento = nil
	if erros := ValidarEndereco(semComplemento); len(erros) != 0 {
		t.Fatalf("complemento ausente não deve gerar erro: %v", erros)
	}

	invalido := Endereco{
		CEP:    "30140-071",
		Estado: "mg",
	}

	erros := ValidarEndereco(invalido)
	for _, campo := range []string{
		"endereco.cep",
		"endereco.logradouro",
		"endereco.numero",
		"endereco.bairro",
		"endereco.cidade",
		"endereco.estado",
	} {
		if _, ok := erros[campo]; !ok {
			t.Errorf("campo %s deveria ter erro, erros: %v", campo, erros)
		}
	}
}

func TestValidarUF(t *testing.T) {
	if !ValidarUF("MG") {
		t.Error("MG deveria ser válida")
	}

	if ValidarUF("mg") || ValidarUF("XX") {
		t.Error("UF minúscula ou inexistente foi aceita")
	}
}
