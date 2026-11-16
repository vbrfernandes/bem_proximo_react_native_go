package main

import "errors"

const confirmacaoExata = "RETOMAR_EXCLUSOES_PENDENTES"

// validarModo impede que a recuperação altere contas sem a opção explícita
// e sem a confirmação literal exigida pelo operador.
func validarModo(executar bool, confirmar string) error {
	if !executar {
		if confirmar != "" {
			return errors.New("-confirmar somente pode ser usado junto de -executar")
		}
		return nil
	}
	if confirmar != confirmacaoExata {
		return errors.New("execução bloqueada: use -executar e -confirmar=RETOMAR_EXCLUSOES_PENDENTES")
	}
	return nil
}
