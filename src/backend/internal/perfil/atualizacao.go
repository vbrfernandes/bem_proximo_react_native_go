package perfil

import (
	"bytes"
	"encoding/json"
	"errors"
)

var (
	ErrJSONInvalido  = errors.New("corpo JSON inválido")
	ErrPatchInvalido = errors.New("dados de atualização inválidos")
)

// Atualizacao representa os campos possíveis do PATCH.
// RawMessage preserva a diferença entre campo ausente e null.
type Atualizacao struct {
	Telefone     json.RawMessage `json:"telefone"`
	NomeCompleto json.RawMessage `json:"nome_completo"`
	RazaoSocial  json.RawMessage `json:"razao_social"`
	NomeFantasia json.RawMessage `json:"nome_fantasia"`
	Instituicao  json.RawMessage `json:"instituicao"`
}

// DecodificarAtualizacao verifica a estrutura inicial
// do JSON antes da validação dos valores e do tipo de conta.
func DecodificarAtualizacao(corpo []byte) (Atualizacao, error) {
	var atualizacao Atualizacao

	corpo = bytes.TrimSpace(corpo)

	if len(corpo) == 0 || corpo[0] != '{' {
		return atualizacao, ErrJSONInvalido
	}

	var campos map[string]json.RawMessage
	if err := json.Unmarshal(corpo, &campos); err != nil {
		return atualizacao, ErrJSONInvalido
	}

	if len(campos) == 0 {
		return atualizacao, ErrPatchInvalido
	}

	for nome := range campos {
		switch nome {
		case "telefone", "nome_completo",
			"razao_social", "nome_fantasia", "instituicao":
			// Campo previsto no contrato.
		default:
			return Atualizacao{}, ErrPatchInvalido
		}
	}

	if err := json.Unmarshal(corpo, &atualizacao); err != nil {
		return Atualizacao{}, ErrJSONInvalido
	}

	return atualizacao, nil
}
