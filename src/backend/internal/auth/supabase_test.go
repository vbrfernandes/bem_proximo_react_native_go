package auth

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestSupabaseVerifierSendsTokenAndReturnsIdentity(t *testing.T) {
	const userID = "550e8400-e29b-41d4-a716-446655440001"
	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet || r.URL.Path != "/auth/v1/user" {
			t.Errorf("requisição inesperada: %s %s", r.Method, r.URL.Path)
		}
		if got := r.Header.Get("apikey"); got != "public-key" {
			t.Errorf("apikey = %q", got)
		}
		if got := r.Header.Get("Authorization"); got != "Bearer access-token" {
			t.Errorf("Authorization = %q", got)
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"id":"` + userID + `","email":"pessoa@example.com"}`))
	}))
	defer server.Close()

	verifier, err := NewSupabaseVerifier(server.URL, "public-key", server.Client())
	if err != nil {
		t.Fatal(err)
	}
	identity, err := verifier.Verify(context.Background(), "access-token")
	if err != nil {
		t.Fatal(err)
	}
	if identity.UserID != userID || identity.Email != "pessoa@example.com" {
		t.Fatalf("identidade inesperada: %+v", identity)
	}
}

func TestSupabaseVerifierDistinguishesInvalidTokenFromServiceFailure(t *testing.T) {
	status := http.StatusUnauthorized
	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(status)
	}))
	defer server.Close()
	verifier, err := NewSupabaseVerifier(server.URL, "public-key", server.Client())
	if err != nil {
		t.Fatal(err)
	}

	_, err = verifier.Verify(context.Background(), "expired-token")
	if !errors.Is(err, ErrInvalidToken) {
		t.Fatalf("401 deveria indicar token inválido: %v", err)
	}

	status = http.StatusServiceUnavailable
	_, err = verifier.Verify(context.Background(), "access-token")
	if err == nil || errors.Is(err, ErrInvalidToken) {
		t.Fatalf("503 deveria indicar falha de serviço: %v", err)
	}
}

func TestSupabaseVerifierRejectsInsecureURL(t *testing.T) {
	if _, err := NewSupabaseVerifier("http://example.com", "public-key", nil); err == nil {
		t.Fatal("URL sem HTTPS deveria ser rejeitada")
	}
}

func TestSupabaseVerifierHealthChecksAuthWithPublishableKey(t *testing.T) {
	status := http.StatusOK
	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet || r.URL.Path != "/auth/v1/health" {
			t.Errorf("requisição inesperada: %s %s", r.Method, r.URL.Path)
		}
		if r.Header.Get("apikey") != "public-key" || r.Header.Get("Authorization") != "" {
			t.Error("health deve usar apenas a chave publicável, sem token de usuário")
		}
		w.WriteHeader(status)
	}))
	defer server.Close()
	verifier, err := NewSupabaseVerifier(server.URL, "public-key", server.Client())
	if err != nil {
		t.Fatal(err)
	}
	if err := verifier.Ping(context.Background()); err != nil {
		t.Fatalf("health do Auth falhou: %v", err)
	}
	status = http.StatusUnauthorized
	if err := verifier.Ping(context.Background()); !errors.Is(err, ErrInvalidAPIKey) {
		t.Fatalf("401 deveria indicar chave rejeitada: %v", err)
	}
	status = http.StatusServiceUnavailable
	if err := verifier.Ping(context.Background()); !errors.Is(err, ErrAuthUnavailable) {
		t.Fatalf("503 deveria indicar serviço indisponível: %v", err)
	}
	status = http.StatusNotFound
	if err := verifier.Ping(context.Background()); !errors.Is(err, ErrUnexpectedAuthResponse) {
		t.Fatalf("404 deveria indicar resposta inesperada: %v", err)
	}
}
func TestSupabaseVerifierConfiguraTransporteExclusivo(t *testing.T) {
	verifier, err := NewSupabaseVerifier(
		"https://example.supabase.co",
		"public-key",
		nil,
	)

	if err != nil {
		t.Fatal(err)
	}

	transport, ok := verifier.client.Transport.(*http.Transport)
	if !ok {
		t.Fatal("esperava transporte HTTP próprio")
	}

	defer transport.CloseIdleConnections()

	if transport == http.DefaultTransport {
		t.Fatal("não deveria compartilhar o transporte padrão")
	}

	if transport.IdleConnTimeout != 30*time.Second {
		t.Fatalf(
			"IdleConnTimeout incorreto: %v",
			transport.IdleConnTimeout,
		)
	}

	if verifier.client.Timeout != 5*time.Second {
		t.Fatalf(
			"timeout incorreto: %v",
			verifier.client.Timeout,
		)
	}
}
func TestSupabaseVerifierClassificaRespostasHTTP(t *testing.T) {
	casos := []struct {
		nome     string
		status   int
		esperado error
	}{
		{
			"token inválido",
			http.StatusUnauthorized,
			ErrInvalidToken,
		},
		{
			"acesso proibido",
			http.StatusForbidden,
			ErrInvalidToken,
		},
		{
			"limite de requisições",
			http.StatusTooManyRequests,
			ErrAuthUnavailable,
		},
		{
			"erro interno do Supabase",
			http.StatusInternalServerError,
			ErrAuthUnavailable,
		},
		{
			"serviço indisponível",
			http.StatusServiceUnavailable,
			ErrAuthUnavailable,
		},
		{
			"resposta inesperada",
			http.StatusBadRequest,
			ErrUnexpectedAuthResponse,
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			servidor := httptest.NewTLSServer(
				http.HandlerFunc(
					func(w http.ResponseWriter, r *http.Request) {
						w.WriteHeader(caso.status)
					},
				),
			)

			defer servidor.Close()

			verifier, err := NewSupabaseVerifier(
				servidor.URL,
				"public-key",
				servidor.Client(),
			)

			if err != nil {
				t.Fatal(err)
			}

			identidade, err := verifier.Verify(
				context.Background(),
				"token-teste",
			)

			if !errors.Is(err, caso.esperado) {
				t.Fatalf(
					"esperado %v; recebido %v",
					caso.esperado,
					err,
				)
			}

			if identidade != (Identity{}) {
				t.Fatal("falha não deveria retornar identidade")
			}
		})
	}
}
func TestSupabaseVerifierTimeoutERecuperacao(t *testing.T) {
	const usuarioID = "550e8400-e29b-41d4-a716-446655440001"

	for _, duranteLeitura := range []bool{false, true} {
		nome := "antes dos cabeçalhos"

		if duranteLeitura {
			nome = "durante leitura do corpo"
		}

		t.Run(nome, func(t *testing.T) {
			liberarResposta := make(chan struct{})

			servidor := httptest.NewTLSServer(
				http.HandlerFunc(
					func(w http.ResponseWriter, r *http.Request) {
						if r.Header.Get("Authorization") == "Bearer token-lento" {
							if duranteLeitura {
								w.Header().Set(
									"Content-Type",
									"application/json",
								)

								w.WriteHeader(http.StatusOK)
								w.(http.Flusher).Flush()
							}

							<-liberarResposta

							return
						}

						w.Header().Set(
							"Content-Type",
							"application/json",
						)

						_, _ = w.Write([]byte(
							`{"id":"` + usuarioID + `","email":"teste@example.org"}`,
						))
					},
				),
			)

			defer servidor.Close()
			defer close(liberarResposta)

			client := servidor.Client()
			client.Timeout = time.Second

			verifier, err := NewSupabaseVerifier(
				servidor.URL,
				"public-key",
				client,
			)

			if err != nil {
				t.Fatal(err)
			}

			identidade, err := verifier.Verify(
				context.Background(),
				"token-lento",
			)

			if !errors.Is(err, ErrAuthUnavailable) {
				t.Fatalf(
					"esperava indisponibilidade; recebido %v",
					err,
				)
			}

			if !errors.Is(err, context.DeadlineExceeded) {
				t.Fatalf(
					"esperava preservar o timeout; recebido %v",
					err,
				)
			}

			if identidade != (Identity{}) {
				t.Fatal("timeout não deveria retornar identidade")
			}

			identidade, err = verifier.Verify(
				context.Background(),
				"token-normal",
			)

			if err != nil {
				t.Fatalf(
					"verificador não recuperou: %v",
					err,
				)
			}

			if identidade.UserID != usuarioID {
				t.Fatalf(
					"identidade incorreta: %+v",
					identidade,
				)
			}
		})
	}
}
func TestSupabaseVerifierRejeitaRespostasInvalidas(t *testing.T) {
	casos := []struct {
		nome  string
		corpo string
	}{
		{
			"corpo vazio",
			"",
		},
		{
			"JSON inválido",
			`{"id":`,
		},
		{
			"identidade incompleta",
			`{}`,
		},
		{
			"UUID inválido",
			`{"id":"invalido","email":"teste@example.org"}`,
		},
		{
			"email ausente",
			`{"id":"550e8400-e29b-41d4-a716-446655440001"}`,
		},
		{
			"conteúdo adicional após JSON",
			`{"id":"550e8400-e29b-41d4-a716-446655440001","email":"teste@example.org"}{}`,
		},
		{
			"resposta acima do limite",
			strings.Repeat("a", (1<<20)+1),
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			servidor := httptest.NewTLSServer(
				http.HandlerFunc(
					func(w http.ResponseWriter, _ *http.Request) {
						w.Header().Set(
							"Content-Type",
							"application/json",
						)

						w.WriteHeader(http.StatusOK)
						_, _ = w.Write([]byte(caso.corpo))
					},
				),
			)

			defer servidor.Close()

			verifier, err := NewSupabaseVerifier(
				servidor.URL,
				"public-key",
				servidor.Client(),
			)

			if err != nil {
				t.Fatal(err)
			}

			identidade, err := verifier.Verify(
				context.Background(),
				"token-teste",
			)

			if !errors.Is(err, ErrUnexpectedAuthResponse) {
				t.Fatalf(
					"esperava resposta inesperada; recebido %v",
					err,
				)
			}

			if identidade != (Identity{}) {
				t.Fatal(
					"resposta inválida não deveria autenticar usuário",
				)
			}
		})
	}
}
