package auth

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

const usuarioAdminTeste = "550e8400-e29b-41d4-a716-446655440001"

// Verifica o metodo, a URL, os headers e o JSON enviados
// ao Supabase Auth para bloquear uma identidade.
func TestSupabaseAdminExcluirUsuarioLogicamente(t *testing.T) {
	casos := []struct {
		nome          string
		chave         string
		authorization string
	}{
		{
			nome:  "chave secreta atual",
			chave: "sb_secret_chave-falsa-apenas-para-teste",
		},
		{
			nome:          "chave legada service role",
			chave:         "header.payload.signature",
			authorization: "Bearer header.payload.signature",
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			chamadas := 0

			servidor := httptest.NewTLSServer(
				http.HandlerFunc(func(
					w http.ResponseWriter,
					r *http.Request,
				) {
					chamadas++

					if r.Method != http.MethodDelete {
						t.Errorf("metodo incorreto: %s", r.Method)
					}

					caminhoEsperado := "/auth/v1/admin/users/" +
						usuarioAdminTeste

					if r.URL.Path != caminhoEsperado {
						t.Errorf("URL incorreta: %s", r.URL.Path)
					}

					if r.Header.Get("apikey") != caso.chave {
						t.Error("apikey incorreta")
					}

					if r.Header.Get("Authorization") != caso.authorization {
						t.Error("Authorization incorreto")
					}

					if r.Header.Get("Content-Type") != "application/json" {
						t.Error("Content-Type incorreto")
					}

					var corpo struct {
						ShouldSoftDelete bool `json:"should_soft_delete"`
					}

					if err := json.NewDecoder(r.Body).Decode(&corpo); err != nil {
						t.Errorf("JSON invalido: %v", err)
					}

					if !corpo.ShouldSoftDelete {
						t.Error("exclusao logica deve ser obrigatoria")
					}

					w.Header().Set("Content-Type", "application/json")
					w.WriteHeader(http.StatusOK)
					_, _ = w.Write([]byte(`{"id":"` +
						usuarioAdminTeste + `"}`))
				}),
			)
			defer servidor.Close()

			admin, err := NewSupabaseAdmin(
				servidor.URL,
				caso.chave,
				servidor.Client(),
			)
			if err != nil {
				t.Fatal(err)
			}

			err = admin.ExcluirUsuarioLogicamente(
				context.Background(),
				usuarioAdminTeste,
			)
			if err != nil {
				t.Fatalf("exclusao logica falhou: %v", err)
			}

			if chamadas != 1 {
				t.Fatalf(
					"esperada 1 requisicao; recebidas %d",
					chamadas,
				)
			}
		})
	}
}

// Verifica o tratamento das respostas de erro
// devolvidas pelo servidor administrativo.
func TestSupabaseAdminMapeiaErros(t *testing.T) {
	casos := []struct {
		nome     string
		status   int
		esperado error
	}{
		{
			nome:     "credencial rejeitada",
			status:   http.StatusUnauthorized,
			esperado: ErrAdminSemPermissao,
		},
		{
			nome:     "acesso proibido",
			status:   http.StatusForbidden,
			esperado: ErrAdminSemPermissao,
		},
		{
			nome:     "usuario inexistente",
			status:   http.StatusNotFound,
			esperado: ErrAdminUsuarioNaoEncontrado,
		},
		{
			nome:     "limite de requisicoes",
			status:   http.StatusTooManyRequests,
			esperado: ErrAdminIndisponivel,
		},
		{
			nome:     "servico indisponivel",
			status:   http.StatusServiceUnavailable,
			esperado: ErrAdminIndisponivel,
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			servidor := httptest.NewTLSServer(
				http.HandlerFunc(func(
					w http.ResponseWriter,
					_ *http.Request,
				) {
					w.WriteHeader(caso.status)
				}),
			)
			defer servidor.Close()

			admin, err := NewSupabaseAdmin(
				servidor.URL,
				"sb_secret_chave-falsa-apenas-para-teste",
				servidor.Client(),
			)
			if err != nil {
				t.Fatal(err)
			}

			err = admin.ExcluirUsuarioLogicamente(
				context.Background(),
				usuarioAdminTeste,
			)

			if !errors.Is(err, caso.esperado) {
				t.Fatalf(
					"esperado %v; recebido %v",
					caso.esperado,
					err,
				)
			}
		})
	}
}

// Um UUID invalido deve ser rejeitado sem enviar
// qualquer requisicao administrativa.
func TestSupabaseAdminRejeitaUUIDInvalido(t *testing.T) {
	chamadas := 0

	servidor := httptest.NewTLSServer(
		http.HandlerFunc(func(
			w http.ResponseWriter,
			_ *http.Request,
		) {
			chamadas++
			w.WriteHeader(http.StatusOK)
		}),
	)
	defer servidor.Close()

	admin, err := NewSupabaseAdmin(
		servidor.URL,
		"sb_secret_chave-falsa-apenas-para-teste",
		servidor.Client(),
	)
	if err != nil {
		t.Fatal(err)
	}

	err = admin.ExcluirUsuarioLogicamente(
		context.Background(),
		"usuario-invalido",
	)

	if err == nil {
		t.Fatal("UUID invalido deveria ser rejeitado")
	}

	if chamadas != 0 {
		t.Fatal("nao deveria consultar o Supabase")
	}
}

// Verifica se configuracoes inseguras sao rejeitadas.
func TestSupabaseAdminRejeitaConfiguracaoInvalida(t *testing.T) {
	casos := []struct {
		nome  string
		url   string
		chave string
	}{
		{
			nome:  "URL HTTP",
			url:   "http://example.com",
			chave: "sb_secret_teste",
		},
		{
			nome:  "URL com credenciais",
			url:   "https://user:pass@example.com",
			chave: "sb_secret_teste",
		},
		{
			nome:  "chave ausente",
			url:   "https://example.supabase.co",
			chave: "",
		},
		{
			nome:  "chave publicavel",
			url:   "https://example.supabase.co",
			chave: "sb_publishable_teste",
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			_, err := NewSupabaseAdmin(
				caso.url,
				caso.chave,
				nil,
			)

			if err == nil {
				t.Fatal("configuracao deveria ser rejeitada")
			}
		})
	}
}

// O cliente administrativo nao deve seguir
// redirecionamentos contendo credenciais.
func TestSupabaseAdminNaoSegueRedirecionamento(t *testing.T) {
	servidor := httptest.NewTLSServer(
		http.HandlerFunc(func(
			w http.ResponseWriter,
			r *http.Request,
		) {
			http.Redirect(
				w,
				r,
				"https://outro-servidor.example/",
				http.StatusFound,
			)
		}),
	)
	defer servidor.Close()

	admin, err := NewSupabaseAdmin(
		servidor.URL,
		"sb_secret_chave-falsa-apenas-para-teste",
		servidor.Client(),
	)
	if err != nil {
		t.Fatal(err)
	}

	err = admin.ExcluirUsuarioLogicamente(
		context.Background(),
		usuarioAdminTeste,
	)

	if err == nil || !strings.Contains(err.Error(), "HTTP 302") {
		t.Fatalf(
			"redirecionamento deveria ser recusado: %v",
			err,
		)
	}
}
