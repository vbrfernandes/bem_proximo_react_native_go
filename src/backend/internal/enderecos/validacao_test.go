package enderecos

import (
	"errors"
	"strings"
	"testing"
)

const corpoValido = `{
	"cep": "30140071",
	"logradouro": "Rua dos Timbiras",
	"numero": "120",
	"complemento": "Apto 301",
	"bairro": "Funcionários",
	"cidade": "Belo Horizonte",
	"estado": "MG"
}`

func camposDoErro(t *testing.T, err error) map[string]string {
	t.Helper()
	var erro *ErroValidacao
	if !errors.As(err, &erro) {
		t.Fatalf("esperado ErroValidacao, obtido %v", err)
	}
	if !errors.Is(err, ErrDadosInvalidos) {
		t.Fatal("ErroValidacao deveria ser ErrDadosInvalidos")
	}
	return erro.Campos
}

func TestDecodificarCriacaoValido(t *testing.T) {
	dados, err := DecodificarCriacao([]byte(corpoValido))
	if err != nil {
		t.Fatalf("erro inesperado: %v", err)
	}
	if dados.CEP != "30140071" || dados.Estado != "MG" ||
		dados.Complemento == nil || *dados.Complemento != "Apto 301" {
		t.Fatalf("dados incorretos: %+v", dados)
	}
}

func TestDecodificarCriacaoNormaliza(t *testing.T) {
	dados, err := DecodificarCriacao([]byte(`{
		"cep": " 30140071 ", "logradouro": "  Rua A ", "numero": "1",
		"complemento": "   ", "bairro": "Centro", "cidade": "BH", "estado": "mg"
	}`))
	if err != nil {
		t.Fatalf("erro inesperado: %v", err)
	}
	if dados.CEP != "30140071" || dados.Logradouro != "Rua A" ||
		dados.Estado != "MG" || dados.Complemento != nil {
		t.Fatalf("normalização incorreta: %+v", dados)
	}
}

func TestDecodificarCriacaoRejeita(t *testing.T) {
	casos := []struct {
		nome  string
		corpo string
		campo string
	}{
		{"cep com máscara", strings.Replace(corpoValido, `"30140071"`, `"30140-071"`, 1), "cep"},
		{"cep curto", strings.Replace(corpoValido, `"30140071"`, `"3014007"`, 1), "cep"},
		{"uf inexistente", strings.Replace(corpoValido, `"MG"`, `"XX"`, 1), "estado"},
		{"número vazio", strings.Replace(corpoValido, `"120"`, `"  "`, 1), "numero"},
		{"logradouro null", strings.Replace(corpoValido, `"Rua dos Timbiras"`, `null`, 1), "logradouro"},
		{"bairro número", strings.Replace(corpoValido, `"Funcionários"`, `10`, 1), "bairro"},
		{"complemento null", strings.Replace(corpoValido, `"Apto 301"`, `null`, 1), "complemento"},
		{"cidade longa", strings.Replace(corpoValido, `"Belo Horizonte"`, `"`+strings.Repeat("a", 101)+`"`, 1), "cidade"},
		{"campo extra", strings.Replace(corpoValido, `"cep"`, `"usuario_id": "x", "cep"`, 1), "usuario_id"},
		{"principal no corpo", strings.Replace(corpoValido, `"cep"`, `"principal": true, "cep"`, 1), "principal"},
		{"sem cidade", `{"cep":"30140071","logradouro":"Rua","numero":"1","bairro":"Centro","estado":"MG"}`, "cidade"},
	}
	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			_, err := DecodificarCriacao([]byte(caso.corpo))
			campos := camposDoErro(t, err)
			if _, ok := campos[caso.campo]; !ok {
				t.Fatalf("esperado erro em %q, campos: %v", caso.campo, campos)
			}
		})
	}
}

func TestDecodificarCriacaoJSONInvalido(t *testing.T) {
	for _, corpo := range []string{``, `[]`, `"texto"`, `{`, `{} {}`, `null`} {
		if _, err := DecodificarCriacao([]byte(corpo)); !errors.Is(err, ErrJSONInvalido) {
			t.Fatalf("%q: esperado ErrJSONInvalido, obtido %v", corpo, err)
		}
	}
}

func dadosAtuais() Dados {
	complemento := "Apto 301"
	return Dados{
		CEP: "30140071", Logradouro: "Rua dos Timbiras", Numero: "120",
		Complemento: &complemento, Bairro: "Funcionários",
		Cidade: "Belo Horizonte", Estado: "MG",
	}
}

func TestAtualizacaoParcial(t *testing.T) {
	a, err := DecodificarAtualizacao([]byte(`{"numero": "200"}`))
	if err != nil {
		t.Fatalf("decodificar: %v", err)
	}
	novo, err := a.Aplicar(dadosAtuais())
	if err != nil {
		t.Fatalf("aplicar: %v", err)
	}
	if novo.Numero != "200" || novo.Logradouro != "Rua dos Timbiras" ||
		novo.Complemento == nil {
		t.Fatalf("atualização parcial incorreta: %+v", novo)
	}
}

func TestAtualizacaoRemoveComplemento(t *testing.T) {
	for _, corpo := range []string{`{"complemento": null}`, `{"complemento": ""}`} {
		a, err := DecodificarAtualizacao([]byte(corpo))
		if err != nil {
			t.Fatalf("decodificar: %v", err)
		}
		novo, err := a.Aplicar(dadosAtuais())
		if err != nil || novo.Complemento != nil {
			t.Fatalf("%s: complemento deveria ser removido: %+v %v", corpo, novo, err)
		}
	}
}

func TestAtualizacaoRejeita(t *testing.T) {
	if _, err := DecodificarAtualizacao([]byte(`{}`)); !errors.Is(err, ErrDadosInvalidos) {
		t.Fatalf("PATCH vazio: %v", err)
	}
	_, err := DecodificarAtualizacao([]byte(`{"principal": true}`))
	if _, ok := camposDoErro(t, err)["principal"]; !ok {
		t.Fatal("principal não pode ir no PATCH")
	}

	a, _ := DecodificarAtualizacao([]byte(`{"cep": null}`))
	if _, err := a.Aplicar(dadosAtuais()); err == nil {
		t.Fatal("cep null deveria ser rejeitado")
	}

	// Endereço antigo sem rua: só pode ser editado se ficar completo.
	incompleto := Dados{Bairro: "Centro", Cidade: "Belo Horizonte", Estado: "MG"}
	a, _ = DecodificarAtualizacao([]byte(`{"bairro": "Savassi"}`))
	campos := camposDoErro(t, func() error { _, err := a.Aplicar(incompleto); return err }())
	for _, campo := range []string{"cep", "logradouro", "numero"} {
		if _, ok := campos[campo]; !ok {
			t.Fatalf("esperado erro em %s: %v", campo, campos)
		}
	}
}
