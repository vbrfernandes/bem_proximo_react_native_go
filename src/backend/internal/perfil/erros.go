package perfil

import "errors"

var (
	ErrPerfilNaoEncontrado = errors.New("perfil não encontrado")
	ErrContaExcluida       = errors.New("conta excluída")
)

// ErroValidacao representa valores rejeitados pela API.
type ErroValidacao struct {
	Campos map[string]string
}

func (e *ErroValidacao) Error() string {
	return ErrPatchInvalido.Error()
}

// Permite reconhecer o erro usando errors.Is.
func (e *ErroValidacao) Unwrap() error {
	return ErrPatchInvalido
}
