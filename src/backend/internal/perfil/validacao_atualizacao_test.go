package perfil

import (
	"strings"
	"testing"
)

func TestValidarAtualizacaoPorTipoDeConta(t *testing.T) {
	cpf := Perfil{TipoConta: ContaCPF}
	cnpj := Perfil{TipoConta: ContaCNPJ}
	institucional := Perfil{
		TipoConta: ContaCNPJ,
		Instituicao: &Instituicao{
			TipoInstituicao: InstituicaoONG,
			NomeResponsavel: "Ana Costa",
		},
	}

	casos := []struct {
		nome          string
		perfil        Perfil
		corpo         string
		campoInvalido string
	}{
		{
			"CPF nome válido",
			cpf,
			`{"nome_completo":"Ana Maria Costa"}`,
			"",
		},
		{
			"CPF nome incompleto",
			cpf,
			`{"nome_completo":"Ana"}`,
			"nome_completo",
		},
		{
			"CPF nome null",
			cpf,
			`{"nome_completo":null}`,
			"nome_completo",
		},
		{
			"CPF não edita razão social",
			cpf,
			`{"razao_social":"Empresa Exemplo"}`,
			"razao_social",
		},
		{
			"Telefone válido",
			cpf,
			`{"telefone":"+5531999998888"}`,
			"",
		},
		{
			"Telefone inválido",
			cpf,
			`{"telefone":"123"}`,
			"telefone",
		},
		{
			"Telefone vazio",
			cpf,
			`{"telefone":""}`,
			"telefone",
		},
		{
			"CNPJ razão social válida",
			cnpj,
			`{"razao_social":"Associação Esperança"}`,
			"",
		},
		{
			"CNPJ nome fantasia válido",
			cnpj,
			`{"nome_fantasia":"Bem Próximo"}`,
			"",
		},
		{
			"CNPJ razão social acima do limite",
			cnpj,
			`{"razao_social":"` + strings.Repeat("x", 201) + `"}`,
			"razao_social",
		},
		{
			"CNPJ geral não altera instituição",
			cnpj,
			`{"instituicao":{"tipo_instituicao":"ONG","nome_responsavel":"Ana Costa"}}`,
			"instituicao",
		},
		{
			"Instituição válida",
			institucional,
			`{"instituicao":{"tipo_instituicao":"ONG","nome_responsavel":"Ana Costa"}}`,
			"",
		},
		{
			"Instituição exige responsável",
			institucional,
			`{"instituicao":{"tipo_instituicao":"ONG"}}`,
			"instituicao",
		},
		{
			"Instituição não aceita tipo inválido",
			institucional,
			`{"instituicao":{"tipo_instituicao":"INVALIDO","nome_responsavel":"Ana Costa"}}`,
			"instituicao.tipo_instituicao",
		},
		{
			"Instituição não aceita campo extra",
			institucional,
			`{"instituicao":{"tipo_instituicao":"ONG","nome_responsavel":"Ana Costa","id":"outro"}}`,
			"instituicao",
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			atualizacao, err := DecodificarAtualizacao(
				[]byte(caso.corpo),
			)
			if err != nil {
				t.Fatal(err)
			}

			_, erros := ValidarAtualizacao(
				atualizacao,
				caso.perfil,
			)

			if caso.campoInvalido == "" {
				if len(erros) != 0 {
					t.Fatalf("Erros inesperados: %v", erros)
				}
				return
			}

			if erros[caso.campoInvalido] == "" {
				t.Fatalf(
					"Esperado erro no campo %s; recebido: %v",
					caso.campoInvalido,
					erros,
				)
			}
		})
	}
}

func TestTelefoneNullLimpaSemAfetarCampoAusente(t *testing.T) {
	perfilAtual := Perfil{TipoConta: ContaCPF}

	casos := []struct {
		nome              string
		corpo             string
		telefoneInformado bool
	}{
		{
			"telefone ausente",
			`{"nome_completo":"Ana Costa"}`,
			false,
		},
		{
			"telefone null",
			`{"telefone":null}`,
			true,
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			a, err := DecodificarAtualizacao([]byte(caso.corpo))
			if err != nil {
				t.Fatal(err)
			}

			resultado, erros := ValidarAtualizacao(a, perfilAtual)
			if len(erros) != 0 {
				t.Fatalf("Erros inesperados: %v", erros)
			}

			if resultado.TelefoneInformado != caso.telefoneInformado {
				t.Fatal("Presença do telefone incorreta")
			}

			if resultado.Telefone != nil {
				t.Fatal("Telefone deveria ser nil")
			}
		})
	}
}
