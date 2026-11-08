package usuarios

import (
	"fmt"
	"regexp"
	"strings"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/validacao"
)

var (
	uuidPattern = regexp.MustCompile(`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`)
	cepPattern  = regexp.MustCompile(`^[0-9]{8}$`)
	ufPattern   = regexp.MustCompile(`^[A-Z]{2}$`)
)

func validarCadastro(identidade auth.Identity, dados Cadastro) error {
	if !uuidPattern.MatchString(identidade.UserID) ||
		identidade.Email != strings.TrimSpace(identidade.Email) ||
		!validacao.ValidarEmail(identidade.Email) {
		return ErrIdentidadeInvalida
	}

	if dados.Telefone != nil {
		if *dados.Telefone == "" || !validacao.ValidarTelefone(*dados.Telefone) {
			return invalido("telefone")
		}
	}

	switch dados.TipoConta {
	case ContaCPF:
		if dados.DadosCPF == nil || dados.DadosCNPJ != nil || dados.Instituicao != nil {
			return invalido("especialização CPF/CNPJ")
		}
		if !validacao.ValidarNomeCompleto(dados.DadosCPF.NomeCompleto) {
			return invalido("nome_completo")
		}
		if !validacao.ValidarCPF(dados.DadosCPF.CPF) {
			return invalido("cpf")
		}
	case ContaCNPJ:
		if dados.DadosCNPJ == nil || dados.DadosCPF != nil {
			return invalido("especialização CPF/CNPJ")
		}
		if !validacao.ValidarCNPJ(dados.DadosCNPJ.CNPJ) {
			return invalido("cnpj")
		}
		if !validacao.ValidarTexto(dados.DadosCNPJ.RazaoSocial, 200) {
			return invalido("razao_social")
		}
		if !validacao.ValidarTexto(dados.DadosCNPJ.NomeFantasia, 200) {
			return invalido("nome_fantasia")
		}
		if dados.Instituicao != nil {
			if !tipoInstituicaoValido(dados.Instituicao.TipoInstituicao) {
				return invalido("instituicao.tipo_instituicao")
			}
			if !validacao.ValidarNomeCompleto(dados.Instituicao.NomeResponsavel) {
				return invalido("instituicao.nome_responsavel")
			}
		}
	default:
		return invalido("tipo_conta")
	}

	e := dados.Endereco
	if !cepPattern.MatchString(e.CEP) {
		return invalido("endereco.cep")
	}
	if !validacao.ValidarTexto(e.Logradouro, 200) {
		return invalido("endereco.logradouro")
	}
	if !validacao.ValidarTexto(e.Numero, 20) {
		return invalido("endereco.numero")
	}
	if !validacao.ValidarTexto(e.Bairro, 100) {
		return invalido("endereco.bairro")
	}
	if !validacao.ValidarTexto(e.Cidade, 100) {
		return invalido("endereco.cidade")
	}
	if !ufPattern.MatchString(e.Estado) {
		return invalido("endereco.estado")
	}
	if e.Complemento != nil && !validacao.ValidarTexto(*e.Complemento, 100) {
		return invalido("endereco.complemento")
	}

	return nil
}

func tipoInstituicaoValido(tipo string) bool {
	switch tipo {
	case "RELIGIOSA", "GOVERNAMENTAL", "BANCO_DE_ALIMENTOS",
		"EMPRESARIAL", "ONG", "OUTRAS":
		return true
	default:
		return false
	}
}

func invalido(campo string) error {
	return fmt.Errorf("%w: %s", ErrCadastroInvalido, campo)
}
