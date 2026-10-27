package validacao

import (
	"regexp"
	"strings"
	"unicode/utf8"
)

// Limites conforme docs/15-Contratos da API.md (seção 3).
const (
	LimiteNomeCompleto = 150
	LimiteEmail        = 320
	LimiteTelefone     = 20
	LimiteRazaoSocial  = 200
	LimiteNomeFantasia = 200
	LimiteLogradouro   = 200
	LimiteNumero       = 20
	LimiteBairro       = 100
	LimiteCidade       = 100
	LimiteComplemento  = 100
)

var (
	regexEmail = regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]+$`)

	ufs = map[string]bool{
		"AC": true, "AL": true, "AP": true, "AM": true, "BA": true, "CE": true,
		"DF": true, "ES": true, "GO": true, "MA": true, "MT": true, "MS": true,
		"MG": true, "PA": true, "PB": true, "PR": true, "PE": true, "PI": true,
		"RJ": true, "RN": true, "RS": true, "RO": true, "RR": true, "SC": true,
		"SP": true, "SE": true, "TO": true,
	}
)

// Endereco é o endereço inicial enviado no cadastro. Complemento é opcional.
type Endereco struct {
	CEP         string
	Logradouro  string
	Numero      string
	Bairro      string
	Cidade      string
	Estado      string
	Complemento *string
}

// ValidarNomeCompleto exige pelo menos duas partes preenchidas e até o limite de caracteres.
func ValidarNomeCompleto(nome string) bool {
	nome = strings.TrimSpace(nome)
	if utf8.RuneCountInString(nome) > LimiteNomeCompleto {
		return false
	}

	partes := strings.Fields(nome)
	return len(partes) >= 2
}

// ValidarTexto exige texto não vazio após o trim e respeita o limite em caracteres.
func ValidarTexto(valor string, maximo int) bool {
	texto := strings.TrimSpace(valor)
	tamanho := utf8.RuneCountInString(texto)

	return tamanho > 0 && tamanho <= maximo
}

// ValidarEmail verifica o formato e o limite de caracteres do e-mail.
func ValidarEmail(email string) bool {
	email = strings.TrimSpace(email)

	return utf8.RuneCountInString(email) <= LimiteEmail && regexEmail.MatchString(email)
}

// ValidarTelefone aceita até o limite de caracteres. O formato é conferido pelo mobile.
func ValidarTelefone(telefone string) bool {
	return utf8.RuneCountInString(telefone) <= LimiteTelefone
}

// ValidarCEP exige exatamente 8 dígitos, sem máscara.
func ValidarCEP(cep string) bool {
	return len(cep) == 8 && somenteDigitos(cep)
}

// ValidarUF exige a sigla de uma unidade federativa, em maiúsculas.
func ValidarUF(uf string) bool {
	return ufs[uf]
}

// ValidarEndereco devolve os erros por campo no formato do contrato (fields).
// Um mapa vazio significa endereço válido.
func ValidarEndereco(endereco Endereco) map[string]string {
	erros := map[string]string{}

	if !ValidarCEP(endereco.CEP) {
		erros["endereco.cep"] = "CEP deve conter 8 dígitos."
	}

	if !ValidarTexto(endereco.Logradouro, LimiteLogradouro) {
		erros["endereco.logradouro"] = "Informe o logradouro."
	}

	if !ValidarTexto(endereco.Numero, LimiteNumero) {
		erros["endereco.numero"] = "Informe o número."
	}

	if !ValidarTexto(endereco.Bairro, LimiteBairro) {
		erros["endereco.bairro"] = "Informe o bairro."
	}

	if !ValidarTexto(endereco.Cidade, LimiteCidade) {
		erros["endereco.cidade"] = "Informe a cidade."
	}

	if !ValidarUF(endereco.Estado) {
		erros["endereco.estado"] = "Informe a UF com 2 letras maiúsculas."
	}

	if endereco.Complemento != nil && utf8.RuneCountInString(strings.TrimSpace(*endereco.Complemento)) > LimiteComplemento {
		erros["endereco.complemento"] = "O complemento deve ter até 100 caracteres."
	}

	return erros
}
