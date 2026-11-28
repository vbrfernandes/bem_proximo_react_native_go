package enderecos

import (
	"context"
	"regexp"
	"strings"
)

var regexUUID = regexp.MustCompile(
	`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`,
)

// idValido evita mandar ao banco um id que não é UUID (ele seria rejeitado
// com erro de tipo). Para o cliente, id inválido = endereço não encontrado.
func idValido(id string) bool {
	return regexUUID.MatchString(id)
}

// Servico aplica as regras de endereços sobre o repositório.
type Servico struct {
	repositorio Repositorio
}

func NovoServico(repositorio Repositorio) *Servico {
	if repositorio == nil {
		panic("repositório de endereços é obrigatório")
	}
	return &Servico{repositorio: repositorio}
}

// Listar devolve os endereços do usuário, com o principal primeiro.
func (s *Servico) Listar(ctx context.Context, usuarioID string) ([]Endereco, error) {
	return s.repositorio.Listar(ctx, usuarioID)
}

// Criar valida o corpo do POST e grava um endereço (não principal).
func (s *Servico) Criar(ctx context.Context, usuarioID string, corpo []byte) (Endereco, error) {
	dados, err := DecodificarCriacao(corpo)
	if err != nil {
		return Endereco{}, err
	}
	return s.repositorio.Criar(ctx, usuarioID, dados)
}

// Atualizar aplica um PATCH parcial sobre um endereço do próprio usuário.
func (s *Servico) Atualizar(
	ctx context.Context,
	usuarioID, enderecoID string,
	corpo []byte,
) (Endereco, error) {
	atualizacao, err := DecodificarAtualizacao(corpo)
	if err != nil {
		return Endereco{}, err
	}
	enderecoID = strings.TrimSpace(enderecoID)
	if !idValido(enderecoID) {
		return Endereco{}, ErrEnderecoNaoEncontrado
	}
	return s.repositorio.Atualizar(ctx, usuarioID, enderecoID, atualizacao.Aplicar)
}

// DefinirPrincipal torna o endereço o principal do usuário. Repetir a
// chamada com o mesmo endereço não muda nada.
func (s *Servico) DefinirPrincipal(
	ctx context.Context,
	usuarioID, enderecoID string,
) (Endereco, error) {
	enderecoID = strings.TrimSpace(enderecoID)
	if !idValido(enderecoID) {
		return Endereco{}, ErrEnderecoNaoEncontrado
	}
	return s.repositorio.DefinirPrincipal(ctx, usuarioID, enderecoID)
}

// PertenceAoUsuario informa se o endereço existe e é do usuário. É a checagem
// que a criação de publicação (#222) deve usar antes de gravar endereco_id.
func (s *Servico) PertenceAoUsuario(
	ctx context.Context,
	usuarioID, enderecoID string,
) (bool, error) {
	enderecoID = strings.TrimSpace(enderecoID)
	if !idValido(enderecoID) {
		return false, nil
	}
	return s.repositorio.PertenceAoUsuario(ctx, usuarioID, enderecoID)
}
