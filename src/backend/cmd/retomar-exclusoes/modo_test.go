package main

import "testing"

func TestValidarModo(t *testing.T) {
	casos := []struct {
		nome       string
		executar   bool
		confirmar  string
		deveFalhar bool
	}{
		{"consulta por padrão", false, "", false},
		{"confirmação isolada rejeitada", false, confirmacaoExata, true},
		{"execução sem confirmação rejeitada", true, "", true},
		{"confirmação incorreta rejeitada", true, "sim", true},
		{"execução confirmada", true, confirmacaoExata, false},
	}
	for _, tc := range casos {
		t.Run(tc.nome, func(t *testing.T) {
			err := validarModo(tc.executar, tc.confirmar)
			if (err != nil) != tc.deveFalhar {
				t.Fatalf("validarModo(%v, %q) = %v; deveFalhar=%v", tc.executar, tc.confirmar, err, tc.deveFalhar)
			}
		})
	}
}
