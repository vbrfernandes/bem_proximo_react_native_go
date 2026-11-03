package perfil

import (
	"bytes"
	"encoding/json"
	"strings"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/validacao"
)

// Contém somente os valores autorizados e validados.
type AtualizacaoValidada struct {
	TelefoneInformado bool
	Telefone          *string
	NomeCompleto      *string
	RazaoSocial       *string
	NomeFantasia      *string
	Instituicao       *Instituicao
}

// Lê um campo de texto, rejeitando null e outros tipos.
func lerTexto(raw json.RawMessage) (string, bool) {
	if len(raw) == 0 ||
		bytes.Equal(bytes.TrimSpace(raw), []byte("null")) {
		return "", false
	}

	var texto string
	if err := json.Unmarshal(raw, &texto); err != nil {
		return "", false
	}

	return strings.TrimSpace(texto), true
}

func tipoInstituicaoValido(tipo TipoInstituicao) bool {
	switch tipo {
	case InstituicaoReligiosa,
		InstituicaoGovernamental,
		InstituicaoBancoAlimentos,
		InstituicaoEmpresarial,
		InstituicaoONG,
		InstituicaoOutras:
		return true
	default:
		return false
	}
}

// Valida os campos de acordo com o perfil existente.
// Os erros serão usados posteriormente no error.fields da API.
func ValidarAtualizacao(
	a Atualizacao,
	atual Perfil,
) (AtualizacaoValidada, map[string]string) {
	var saida AtualizacaoValidada
	erros := make(map[string]string)

	// Telefone: ausente não altera; null remove.
	if a.Telefone != nil {
		saida.TelefoneInformado = true

		if !bytes.Equal(
			bytes.TrimSpace(a.Telefone),
			[]byte("null"),
		) {
			telefone, ok := lerTexto(a.Telefone)

			if !ok || telefone == "" ||
				!validacao.ValidarTelefone(telefone) {
				erros["telefone"] =
					"Informe telefone válido ou null para limpar."
			} else {
				saida.Telefone = &telefone
			}
		}
	}

	// Nome completo: somente pessoa física.
	if a.NomeCompleto != nil {
		if atual.TipoConta != ContaCPF {
			erros["nome_completo"] =
				"Campo incompatível com o tipo de conta."
		} else if nome, ok := lerTexto(a.NomeCompleto); !ok ||
			!validacao.ValidarNomeCompleto(nome) {
			erros["nome_completo"] =
				"Informe nome completo válido, com até 150 caracteres."
		} else {
			saida.NomeCompleto = &nome
		}
	}

	// Razão social: somente CNPJ.
	if a.RazaoSocial != nil {
		if atual.TipoConta != ContaCNPJ {
			erros["razao_social"] =
				"Campo incompatível com o tipo de conta."
		} else if texto, ok := lerTexto(a.RazaoSocial); !ok ||
			!validacao.ValidarTexto(
				texto,
				validacao.LimiteRazaoSocial,
			) {
			erros["razao_social"] =
				"Informe razão social válida, com até 200 caracteres."
		} else {
			saida.RazaoSocial = &texto
		}
	}

	// Nome fantasia: somente CNPJ.
	if a.NomeFantasia != nil {
		if atual.TipoConta != ContaCNPJ {
			erros["nome_fantasia"] =
				"Campo incompatível com o tipo de conta."
		} else if texto, ok := lerTexto(a.NomeFantasia); !ok ||
			!validacao.ValidarTexto(
				texto,
				validacao.LimiteNomeFantasia,
			) {
			erros["nome_fantasia"] =
				"Informe nome fantasia válido, com até 200 caracteres."
		} else {
			saida.NomeFantasia = &texto
		}
	}

	// Instituição: somente especialização já existente.
	if a.Instituicao != nil {
		if atual.TipoConta != ContaCNPJ ||
			atual.Instituicao == nil {
			erros["instituicao"] =
				"Campo permitido somente para instituição já cadastrada."
		} else {
			var campos map[string]json.RawMessage

			err := json.Unmarshal(a.Instituicao, &campos)

			_, temTipo := campos["tipo_instituicao"]
			_, temResponsavel := campos["nome_responsavel"]

			if err != nil || len(campos) != 2 ||
				!temTipo || !temResponsavel {
				erros["instituicao"] =
					"Informe tipo_instituicao e nome_responsavel."
			} else {
				tipo, tipoOK := lerTexto(
					campos["tipo_instituicao"],
				)
				nome, nomeOK := lerTexto(
					campos["nome_responsavel"],
				)

				tipoValido := tipoOK &&
					tipoInstituicaoValido(TipoInstituicao(tipo))

				nomeValido := nomeOK &&
					validacao.ValidarNomeCompleto(nome)

				if !tipoValido {
					erros["instituicao.tipo_instituicao"] =
						"Tipo de instituição inválido."
				}

				if !nomeValido {
					erros["instituicao.nome_responsavel"] =
						"Informe nome completo válido, com até 150 caracteres."
				}

				if tipoValido && nomeValido {
					saida.Instituicao = &Instituicao{
						TipoInstituicao: TipoInstituicao(tipo),
						NomeResponsavel: nome,
					}
				}
			}
		}
	}

	// Nenhuma atualização parcial é autorizada quando há erros.
	if len(erros) > 0 {
		return AtualizacaoValidada{}, erros
	}

	return saida, nil
}
