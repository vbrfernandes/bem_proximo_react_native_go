package perfil

import (
	"errors"
	"testing"
)

func TestDecodificarAtualizacao(t *testing.T) {
	casos := []struct {
		nome         string
		corpo        string
		erroEsperado error
	}{
		{
			nome:  "atualizacao valida",
			corpo: `{"nome_completo":"Ana Maria Costa"}`,
		},
		{
			nome:  "telefone nulo",
			corpo: `{"telefone":null}`,
		},
		{
			nome:         "corpo vazio",
			corpo:        `{}`,
			erroEsperado: ErrPatchInvalido,
		},
		{
			nome:         "campo proibido",
			corpo:        `{"senha_hash":"segredo"}`,
			erroEsperado: ErrPatchInvalido,
		},
		{
			nome:         "alterar identidade",
			corpo:        `{"usuario_id":"outro-usuario"}`,
			erroEsperado: ErrPatchInvalido,
		},
		{
			// #145: o e-mail muda só pelo Supabase Auth (com confirmação nos
			// dois e-mails); o trigger do banco sincroniza usuario.email.
			nome:         "alterar email",
			corpo:        `{"email":"novo@example.org"}`,
			erroEsperado: ErrPatchInvalido,
		},
		{
			nome:         "JSON malformado",
			corpo:        `{"telefone":`,
			erroEsperado: ErrJSONInvalido,
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			_, err := DecodificarAtualizacao([]byte(caso.corpo))

			if !errors.Is(err, caso.erroEsperado) {
				t.Fatalf(
					"erro recebido: %v; esperado: %v",
					err,
					caso.erroEsperado,
				)
			}
		})
	}
}

func TestTelefoneAusenteDiferenteDeNull(t *testing.T) {
	semTelefone, err := DecodificarAtualizacao(
		[]byte(`{"nome_completo":"Ana Costa"}`),
	)
	if err != nil {
		t.Fatal(err)
	}

	comTelefoneNulo, err := DecodificarAtualizacao(
		[]byte(`{"telefone":null}`),
	)
	if err != nil {
		t.Fatal(err)
	}

	if semTelefone.Telefone != nil {
		t.Fatal("telefone deveria estar ausente")
	}

	if string(comTelefoneNulo.Telefone) != "null" {
		t.Fatal("telefone deveria conter null explícito")
	}
}
