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
)

var (
	regexEmail    = regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]+$`)
	regexTelefone = regexp.MustCompile(`^\+?[0-9]{10,13}$`)
)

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

// ValidarTelefone aceita telefone vazio, pois o campo é opcional no contrato.
// Quando preenchido, exige até o limite de caracteres e o formato de número
// com DDD, com + opcional no início (ex.: +5531999998888).
func ValidarTelefone(telefone string) bool {
	if telefone == "" {
		return true
	}

	return utf8.RuneCountInString(telefone) <= LimiteTelefone && regexTelefone.MatchString(telefone)
}
