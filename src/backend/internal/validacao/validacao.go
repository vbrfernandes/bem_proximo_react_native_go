// Package validacao valida os dados de cadastro recebidos pela API.
//
// Segundo docs/15-Contratos da API.md, o cliente remove a formatação antes
// do envio. Por isso estas funções validam o formato recebido e não
// normalizam a entrada.
package validacao

import (
	"regexp"
)

var regexCNPJ = regexp.MustCompile(`^[A-Z0-9]{12}[0-9]{2}$`)

var (
	pesosCNPJPrimeiroDigito = []int{5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2}
	pesosCNPJSegundoDigito  = []int{6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2}
)

// ValidarCPF aceita somente 11 dígitos, sem pontuação, com dígitos verificadores válidos.
func ValidarCPF(cpf string) bool {
	if len(cpf) != 11 || !somenteDigitos(cpf) || todosIguais(cpf) {
		return false
	}

	for posicao := 9; posicao <= 10; posicao++ {
		soma := 0
		for i := 0; i < posicao; i++ {
			soma += int(cpf[i]-'0') * (posicao + 1 - i)
		}

		resto := (soma * 10) % 11
		if resto == 10 {
			resto = 0
		}

		if resto != int(cpf[posicao]-'0') {
			return false
		}
	}

	return true
}

// ValidarCNPJ aceita 14 caracteres já normalizados (maiúsculas e dígitos).
// Os 12 primeiros podem ser letras ou dígitos; os 2 últimos são dígitos verificadores.
func ValidarCNPJ(cnpj string) bool {
	if !regexCNPJ.MatchString(cnpj) || todosIguais(cnpj) {
		return false
	}

	primeiro := digitoCNPJ(cnpj[:12], pesosCNPJPrimeiroDigito)
	segundo := digitoCNPJ(cnpj[:12]+string(rune('0'+primeiro)), pesosCNPJSegundoDigito)

	return cnpj[12:] == string(rune('0'+primeiro))+string(rune('0'+segundo))
}

// ValidarSenha segue a política do Supabase Auth (RF02-T01):
// mínimo de 8 caracteres, com letra minúscula, letra maiúscula e número.
func ValidarSenha(senha string) bool {
	if len(senha) < 8 {
		return false
	}

	var temMinuscula, temMaiuscula, temDigito bool
	for i := 0; i < len(senha); i++ {
		c := senha[i]
		switch {
		case c >= 'a' && c <= 'z':
			temMinuscula = true
		case c >= 'A' && c <= 'Z':
			temMaiuscula = true
		case c >= '0' && c <= '9':
			temDigito = true
		}
	}

	return temMinuscula && temMaiuscula && temDigito
}

func digitoCNPJ(base string, pesos []int) int {
	soma := 0
	for i := 0; i < len(base); i++ {
		soma += int(base[i]-'0') * pesos[i]
	}

	resto := soma % 11
	if resto < 2 {
		return 0
	}

	return 11 - resto
}

func somenteDigitos(valor string) bool {
	for i := 0; i < len(valor); i++ {
		if valor[i] < '0' || valor[i] > '9' {
			return false
		}
	}

	return true
}

func todosIguais(valor string) bool {
	for i := 1; i < len(valor); i++ {
		if valor[i] != valor[0] {
			return false
		}
	}

	return true
}
