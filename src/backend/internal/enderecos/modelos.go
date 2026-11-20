// Package enderecos gerencia os endereços do usuário autenticado (#227):
// listar, criar, editar e escolher o principal. O usuário vem sempre do
// token; um endereço de outra pessoa é tratado como inexistente.
package enderecos

import (
	"context"
	"errors"
)

// LimiteEnderecosPorUsuario evita crescimento sem controle da tabela.
const LimiteEnderecosPorUsuario = 10

// Endereco é a representação devolvida pela API.
type Endereco struct {
	ID          string  `json:"id"`
	CEP         string  `json:"cep"`
	Logradouro  string  `json:"logradouro"`
	Numero      string  `json:"numero"`
	Complemento *string `json:"complemento,omitempty"`
	Bairro      string  `json:"bairro"`
	Cidade      string  `json:"cidade"`
	Estado      string  `json:"estado"`
	Principal   bool    `json:"principal"`
}

// Dados são os campos editáveis de um endereço, já normalizados.
type Dados struct {
	CEP         string
	Logradouro  string
	Numero      string
	Complemento *string
	Bairro      string
	Cidade      string
	Estado      string
}

// Dados extrai os campos editáveis de um endereço.
func (e Endereco) Dados() Dados {
	return Dados{
		CEP:         e.CEP,
		Logradouro:  e.Logradouro,
		Numero:      e.Numero,
		Complemento: e.Complemento,
		Bairro:      e.Bairro,
		Cidade:      e.Cidade,
		Estado:      e.Estado,
	}
}

var (
	ErrPerfilNaoEncontrado = errors.New("perfil não encontrado")
	// Conta que não está ATIVA (exclusão solicitada ou excluída).
	ErrContaExcluida         = errors.New("conta não está ativa")
	ErrEnderecoNaoEncontrado = errors.New("endereço não encontrado")
	ErrLimiteEnderecos       = errors.New("limite de endereços atingido")
	ErrJSONInvalido          = errors.New("corpo JSON inválido")
	ErrDadosInvalidos        = errors.New("dados de endereço inválidos")
)

// ErroValidacao lista os campos rejeitados (vai para error.fields).
type ErroValidacao struct {
	Campos map[string]string
}

func (e *ErroValidacao) Error() string { return ErrDadosInvalidos.Error() }

// Unwrap permite errors.Is(err, ErrDadosInvalidos).
func (e *ErroValidacao) Unwrap() error { return ErrDadosInvalidos }

// Repositorio é a persistência usada pelo serviço. Toda operação recebe o
// usuário do token e só enxerga os endereços dele.
type Repositorio interface {
	Listar(ctx context.Context, usuarioID string) ([]Endereco, error)
	Criar(ctx context.Context, usuarioID string, dados Dados) (Endereco, error)
	// Atualizar trava o endereço, chama aplicar com os dados atuais e grava o
	// resultado. Um erro de aplicar cancela a alteração.
	Atualizar(
		ctx context.Context,
		usuarioID, enderecoID string,
		aplicar func(atual Dados) (Dados, error),
	) (Endereco, error)
	DefinirPrincipal(ctx context.Context, usuarioID, enderecoID string) (Endereco, error)
	PertenceAoUsuario(ctx context.Context, usuarioID, enderecoID string) (bool, error)
}
