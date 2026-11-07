package perfil

import (
	"encoding/json"
	"testing"
	"time"
)

func TestPerfilCPFSegueContratoJSON(t *testing.T) {
	data := time.Date(
		2026, 10, 20, 22, 30, 0, 0, time.UTC,
	)

	p := Perfil{
		ID:           "550e8400-e29b-41d4-a716-446655440001",
		Email:        "ana@example.org",
		Status:       StatusAtiva,
		CriadoEm:     data,
		AtualizadoEm: data,
		TipoConta:    ContaCPF,
		DadosCPF: &DadosCPF{
			NomeCompleto: "Ana Costa",
			CPF:          "52998224725",
		},
		Endereco: Endereco{
			CEP:        "30140071",
			Logradouro: "Rua dos Timbiras",
			Numero:     "120",
			Bairro:     "Funcionários",
			Cidade:     "Belo Horizonte",
			Estado:     "MG",
		},
	}

	corpo, err := json.Marshal(p)
	if err != nil {
		t.Fatal(err)
	}

	var campos map[string]json.RawMessage
	if err := json.Unmarshal(corpo, &campos); err != nil {
		t.Fatal(err)
	}

	for _, campo := range []string{
		"telefone",
		"excluido_em",
		"dados_cnpj",
		"instituicao",
	} {
		if string(campos[campo]) != "null" {
			t.Errorf("%s deveria ser null", campo)
		}
	}

	if string(campos["tipo_conta"]) != `"CPF"` {
		t.Fatal("Tipo de conta incorreto")
	}

	if _, existe := campos["senha_hash"]; existe {
		t.Fatal("Perfil não pode expor senha_hash")
	}

	var endereco map[string]json.RawMessage
	if err := json.Unmarshal(campos["endereco"], &endereco); err != nil {
		t.Fatal(err)
	}

	if _, existe := endereco["complemento"]; existe {
		t.Fatal("Complemento ausente deve ser omitido")
	}
}

func TestPerfilCNPJIncluiResponsavel(t *testing.T) {
	p := Perfil{
		TipoConta: ContaCNPJ,
		DadosCNPJ: &DadosCNPJ{
			RazaoSocial:  "Associação Exemplo",
			NomeFantasia: "Rede Exemplo",
			CNPJ:         "11444777000161",
		},
		Instituicao: &Instituicao{
			TipoInstituicao: InstituicaoONG,
			NomeResponsavel: "Joana Ferreira",
		},
	}

	corpo, err := json.Marshal(p)
	if err != nil {
		t.Fatal(err)
	}

	var campos map[string]json.RawMessage
	if err := json.Unmarshal(corpo, &campos); err != nil {
		t.Fatal(err)
	}

	if string(campos["dados_cpf"]) != "null" {
		t.Fatal("Dados CPF deveriam ser null")
	}

	var instituicao map[string]string
	if err := json.Unmarshal(
		campos["instituicao"], &instituicao,
	); err != nil {
		t.Fatal(err)
	}

	if instituicao["nome_responsavel"] != "Joana Ferreira" {
		t.Fatal("Responsável incorreto")
	}

	if instituicao["tipo_instituicao"] != "ONG" {
		t.Fatal("Tipo da instituição incorreto")
	}
}
