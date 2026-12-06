package perfil

import "time"

type TipoConta string

const (
	ContaCPF  TipoConta = "CPF"
	ContaCNPJ TipoConta = "CNPJ"
)

type StatusConta string

const (
	StatusAtiva              StatusConta = "ATIVA"
	StatusExclusaoSolicitada StatusConta = "EXCLUSAO_SOLICITADA"
	StatusExcluida           StatusConta = "EXCLUIDA"
)

type TipoInstituicao string

const (
	InstituicaoReligiosa      TipoInstituicao = "RELIGIOSA"
	InstituicaoGovernamental  TipoInstituicao = "GOVERNAMENTAL"
	InstituicaoBancoAlimentos TipoInstituicao = "BANCO_DE_ALIMENTOS"
	InstituicaoEmpresarial    TipoInstituicao = "EMPRESARIAL"
	InstituicaoONG            TipoInstituicao = "ONG"
	InstituicaoOutras         TipoInstituicao = "OUTRAS"
)

type Endereco struct {
	CEP         string  `json:"cep"`
	Logradouro  string  `json:"logradouro"`
	Numero      string  `json:"numero"`
	Complemento *string `json:"complemento,omitempty"`
	Bairro      string  `json:"bairro"`
	Cidade      string  `json:"cidade"`
	Estado      string  `json:"estado"`
}

type EnderecoCadastrado struct {
	ID string `json:"id"`
	Endereco
	Principal bool `json:"principal"`
}

type DadosCPF struct {
	NomeCompleto string `json:"nome_completo"`
	CPF          string `json:"cpf"`
}

type DadosCNPJ struct {
	RazaoSocial  string `json:"razao_social"`
	NomeFantasia string `json:"nome_fantasia"`
	CNPJ         string `json:"cnpj"`
}

type Instituicao struct {
	TipoInstituicao TipoInstituicao `json:"tipo_instituicao"`
	NomeResponsavel string          `json:"nome_responsavel"`
}

type Perfil struct {
	FotoPerfil   *string              `json:"foto_perfil"`
	ID           string               `json:"id"`
	Email        string               `json:"email"`
	Telefone     *string              `json:"telefone"`
	Status       StatusConta          `json:"status"`
	CriadoEm     time.Time            `json:"criado_em"`
	AtualizadoEm time.Time            `json:"atualizado_em"`
	ExcluidoEm   *time.Time           `json:"excluido_em"`
	Endereco     Endereco             `json:"endereco"`
	Enderecos    []EnderecoCadastrado `json:"enderecos"`
	TipoConta    TipoConta            `json:"tipo_conta"`
	DadosCPF     *DadosCPF            `json:"dados_cpf"`
	DadosCNPJ    *DadosCNPJ           `json:"dados_cnpj"`
	Instituicao  *Instituicao         `json:"instituicao"`
}
