package database

import (
	"context"
	"strings"
	"testing"
)

func TestNewPoolRejectsMissingURL(t *testing.T) {
	if _, err := NewPool(context.Background(), ""); err == nil {
		t.Fatal("DATABASE_URL vazia deveria ser rejeitada")
	}
}

func TestNewPoolRejectsInvalidURLWithoutExposingCredential(t *testing.T) {
	const secret = "secret-value"
	if _, err := NewPool(context.Background(), "postgresql://user:"+secret+"@["); err == nil {
		t.Fatal("DATABASE_URL inválida deveria ser rejeitada")
	} else if strings.Contains(err.Error(), secret) {
		t.Fatal("erro não pode expor a senha")
	}
}

func TestNewPoolDoesNotRequireAnAvailableDatabaseAtStartup(t *testing.T) {
	pool, err := NewPool(context.Background(), "postgresql://user:password@localhost:1/database?sslmode=disable")
	if err != nil {
		t.Fatalf("criar pool sem conexão imediata: %v", err)
	}
	pool.Close()
}
