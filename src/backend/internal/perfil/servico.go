package perfil

import (
	"context"
)

// Repositorio define as operações de persistência
// necessárias para consultar e editar perfis.
type Repositorio interface {
	ConsultarPerfil(
		ctx context.Context,
		usuarioID string,
	) (Perfil, error)

	AtualizarPerfil(
		ctx context.Context,
		usuarioID string,
		dados AtualizacaoValidada,
	) (Perfil, error)
}

// Servico concentra as regras de negócio de perfil.
type Servico struct {
	repositorio Repositorio
}

// NovoServico recebe a implementação do repositório.
func NovoServico(repositorio Repositorio) *Servico {
	if repositorio == nil {
		panic("repositório de perfil é obrigatório")
	}

	return &Servico{
		repositorio: repositorio,
	}
}

// ConsultarPerfil consulta os dados de um usuário autenticado.
func (s *Servico) ConsultarPerfil(
	ctx context.Context,
	usuarioID string,
) (Perfil, error) {
	return s.repositorio.ConsultarPerfil(ctx, usuarioID)
}

// AtualizarPerfil valida uma solicitação de edição
// antes de encaminhá-la ao repositório.
func (s *Servico) AtualizarPerfil(
	ctx context.Context,
	usuarioID string,
	corpo []byte,
) (Perfil, error) {

	// 1. Verifica o JSON e os nomes dos campos.
	atualizacao, err := DecodificarAtualizacao(corpo)
	if err != nil {
		return Perfil{}, err
	}

	// 2. Consulta o perfil existente.
	atual, err := s.repositorio.ConsultarPerfil(
		ctx,
		usuarioID,
	)
	if err != nil {
		return Perfil{}, err
	}

	// 3. Bloqueia contas excluídas.
	if atual.Status == StatusExcluida {
		return Perfil{}, ErrContaExcluida
	}

	// 4. Valida os campos conforme o tipo de conta.
	dados, camposInvalidos := ValidarAtualizacao(
		atualizacao,
		atual,
	)

	if len(camposInvalidos) > 0 {
		return Perfil{}, &ErroValidacao{
			Campos: camposInvalidos,
		}
	}

	// 5. Solicita a persistência dos dados validados.
	// A transação PostgreSQL será implementada depois.
	return s.repositorio.AtualizarPerfil(
		ctx,
		usuarioID,
		dados,
	)
}
