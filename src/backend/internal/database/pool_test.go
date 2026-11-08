package database

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"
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

// fakePinger permite verificar o timeout e os erros sem conexao externa.
type fakePinger struct {
	ping func(context.Context) error
}

func (f fakePinger) Ping(ctx context.Context) error { return f.ping(ctx) }

func TestCheckConnectionSuccessWithDeadline(t *testing.T) {
	called := false
	err := CheckConnection(context.Background(), fakePinger{ping: func(ctx context.Context) error {
		called = true
		deadline, ok := ctx.Deadline()
		if !ok {
			t.Fatal("a verificacao deve definir prazo de conexao")
		}
		if remaining := time.Until(deadline); remaining <= 0 || remaining > 3*time.Second {
			t.Fatalf("prazo de conexao inesperado: %v", remaining)
		}
		return nil
	}})
	if err != nil || !called {
		t.Fatalf("ping deve executar com sucesso: chamado=%v, erro=%v", called, err)
	}
}

func TestCheckConnectionPropagatesFailure(t *testing.T) {
	failure := errors.New("conexao indisponivel")
	err := CheckConnection(context.Background(), fakePinger{ping: func(context.Context) error {
		return failure
	}})
	if !errors.Is(err, failure) {
		t.Fatalf("esperado erro de conexao, obtido: %v", err)
	}
}

func TestCheckConnectionRespectsCanceledContext(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	err := CheckConnection(ctx, fakePinger{ping: func(ctx context.Context) error {
		return ctx.Err()
	}})
	if !errors.Is(err, context.Canceled) {
		t.Fatalf("esperado cancelamento, obtido: %v", err)
	}
}

func TestCheckConnectionRejectsNilPinger(t *testing.T) {
	if err := CheckConnection(context.Background(), nil); err == nil {
		t.Fatal("verificacao sem pool deve falhar")
	}
}
