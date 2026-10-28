package validacao

import "testing"

func TestValidarCPF(t *testing.T) {
	casos := []struct {
		nome     string
		cpf      string
		esperado bool
	}{
		{"valido", "52998224725", true},
		{"digito verificador errado", "52998224726", false},
		{"todos iguais", "11111111111", false},
		{"com pontuacao", "529.982.247-25", false},
		{"curto", "123", false},
		{"letras", "5299822472A", false},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			if got := ValidarCPF(caso.cpf); got != caso.esperado {
				t.Errorf("ValidarCPF(%q) = %v, esperado %v", caso.cpf, got, caso.esperado)
			}
		})
	}
}

func TestValidarCNPJ(t *testing.T) {
	casos := []struct {
		nome     string
		cnpj     string
		esperado bool
	}{
		{"numerico valido", "11444777000161", true},
		{"alfanumerico valido", "AB123456000110", true},
		{"digito verificador errado", "11444777000162", false},
		{"todos iguais", "11111111111111", false},
		{"com pontuacao", "11.444.777/0001-61", false},
		{"curto", "1144477700016", false},
		{"minusculas", "ab123456000110", false},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			if got := ValidarCNPJ(caso.cnpj); got != caso.esperado {
				t.Errorf("ValidarCNPJ(%q) = %v, esperado %v", caso.cnpj, got, caso.esperado)
			}
		})
	}
}

func TestValidarSenha(t *testing.T) {
	casos := []struct {
		nome     string
		senha    string
		esperado bool
	}{
		{"valida", "Senha123", true},
		{"curta", "Senh12", false},
		{"sem maiuscula", "senha1234", false},
		{"sem minuscula", "SENHA1234", false},
		{"sem numero", "SenhaForte", false},
		{"caractere especial nao obrigatorio", "Senha1234", true},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			if got := ValidarSenha(caso.senha); got != caso.esperado {
				t.Errorf("ValidarSenha(%q) = %v, esperado %v", caso.senha, got, caso.esperado)
			}
		})
	}
}
