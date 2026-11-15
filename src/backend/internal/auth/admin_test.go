package auth

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
)

const usuarioAdminTeste = "550e8400-e29b-41d4-a716-446655440001"

func TestSupabaseAdminExcluiUsuarioComChaveSecreta(t *testing.T) {
	chamadas := 0
	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		chamadas++
		if r.Method != http.MethodDelete || r.URL.Path != "/auth/v1/admin/users/"+usuarioAdminTeste {
			t.Errorf("requisição inesperada: %s %s", r.Method, r.URL.Path)
		}
		if got := r.Header.Get("apikey"); got != "secret-key" {
			t.Errorf("apikey = %q", got)
		}
		if got := r.Header.Get("Authorization"); got != "" {
			t.Errorf("Authorization deveria ficar vazio, veio %q", got)
		}
		w.WriteHeader(http.StatusOK)
	}))
	defer server.Close()

	admin, err := NewSupabaseAdmin(server.URL, "secret-key", server.Client())
	if err != nil {
		t.Fatal(err)
	}
	if err := admin.ExcluirUsuario(context.Background(), usuarioAdminTeste); err != nil {
		t.Fatalf("ExcluirUsuario() retornou erro: %v", err)
	}
	if chamadas != 1 {
		t.Fatalf("chamadas = %d; esperado 1", chamadas)
	}
}

func TestSupabaseAdminTrataRespostas(t *testing.T) {
	casos := []struct {
		nome     string
		status   int
		esperado error
	}{
		{"usuario ja removido", http.StatusNotFound, nil},
		{"chave rejeitada", http.StatusUnauthorized, ErrInvalidAPIKey},
		{"sem permissao", http.StatusForbidden, ErrInvalidAPIKey},
		{"auth fora do ar", http.StatusServiceUnavailable, ErrAuthUnavailable},
		{"resposta inesperada", http.StatusBadRequest, ErrUnexpectedAuthResponse},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				w.WriteHeader(caso.status)
			}))
			defer server.Close()

			admin, err := NewSupabaseAdmin(server.URL, "secret-key", server.Client())
			if err != nil {
				t.Fatal(err)
			}
			err = admin.ExcluirUsuario(context.Background(), usuarioAdminTeste)
			if caso.esperado == nil && err != nil {
				t.Fatalf("esperado sucesso, veio %v", err)
			}
			if caso.esperado != nil && !errors.Is(err, caso.esperado) {
				t.Fatalf("erro = %v; esperado %v", err, caso.esperado)
			}
		})
	}
}

func TestSupabaseAdminRejeitaIDInvalidoSemChamarServidor(t *testing.T) {
	server := httptest.NewTLSServer(http.HandlerFunc(func(_ http.ResponseWriter, _ *http.Request) {
		t.Error("não deveria chamar o Supabase com ID inválido")
	}))
	defer server.Close()

	admin, err := NewSupabaseAdmin(server.URL, "secret-key", server.Client())
	if err != nil {
		t.Fatal(err)
	}
	if err := admin.ExcluirUsuario(context.Background(), "../outro-usuario"); err == nil {
		t.Fatal("ID inválido deveria ser rejeitado")
	}
}

func TestSupabaseAdminExigeHTTPSeChave(t *testing.T) {
	if _, err := NewSupabaseAdmin("http://example.com", "secret-key", nil); err == nil {
		t.Fatal("URL sem HTTPS deveria ser rejeitada")
	}
	if _, err := NewSupabaseAdmin("https://example.supabase.co", " ", nil); err == nil {
		t.Fatal("chave vazia deveria ser rejeitada")
	}
}
