package auth

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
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
