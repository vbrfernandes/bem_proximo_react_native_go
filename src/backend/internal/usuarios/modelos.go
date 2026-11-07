// Package usuarios implementa somente a persistencia de novos perfis.
// Autenticacao, criacao da identidade e handlers HTTP pertencem a outros fluxos.
package usuarios

import (
	"context"
	"errors"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
)

type TipoConta string

const (
	ContaCPF  TipoConta = "CPF"
	ContaCNPJ TipoConta = "CNPJ"
)

type DadosCPF struct {
	NomeCompleto string
	CPF          string
}

type DadosCNPJ struct {
	RazaoSocial  string
	NomeFantasia string
	CNPJ         string
}

type Instituicao struct {
	TipoInstituicao string
	NomeResponsavel string
}

type Endereco struct {
	CEP         string
	Logradouro  string
	Numero      string
	Complemento *string
	Bairro      string
	Cidade      string
	Estado      string
}

// Cadastro nao contem ID, e-mail ou senha. ID e e-mail sao derivados
// exclusivamente da identidade ja verificada pelo middleware Supabase Auth.
// O servico HTTP deve converter o payload plano em um destes modelos.
type Cadastro struct {
	TipoConta   TipoConta
	Telefone    *string
	DadosCPF    *DadosCPF
	DadosCNPJ   *DadosCNPJ
	Instituicao *Instituicao
	Endereco    Endereco
}

var (
	ErrIdentidadeInvalida   = errors.New("identidade do Supabase Auth inválida")
	ErrIdentidadeSemAuth    = errors.New("identidade não existe no Supabase Auth")
	ErrCadastroInvalido     = errors.New("dados de cadastro inválidos")
	ErrPerfilJaExiste       = errors.New("perfil já cadastrado")
	ErrEmailJaExiste        = errors.New("e-mail já cadastrado")
	ErrDocumentoJaExiste    = errors.New("documento já cadastrado")
	ErrConflitoPersistencia = errors.New("conflito na persistência do cadastro")
)

// Repositorio e a dependencia consumida pelo servico de cadastro (RF01-T04).
type Repositorio interface {
	Criar(ctx context.Context, identidade auth.Identity, cadastro Cadastro) error
	BuscarPerfil(ctx context.Context, id string) (Perfil, error)
}
