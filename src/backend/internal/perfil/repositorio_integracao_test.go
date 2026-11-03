package perfil

import (
	"context"
	"errors"
	"os"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

func TestRepositorioPostgresIntegracao(t *testing.T) {
	// A integração só roda com banco de testes configurado.
	databaseURL := os.Getenv("TEST_DATABASE_URL")
	if databaseURL == "" {
		t.Skip("TEST_DATABASE_URL não configurada")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	// Cria uma conexão real ao PostgreSQL.
	pool, err := pgxpool.New(ctx, databaseURL)
	if err != nil {
		t.Fatalf("criar pool: %v", err)
	}
	defer pool.Close()

	if err := pool.Ping(ctx); err != nil {
		t.Fatalf("conectar ao PostgreSQL: %v", err)
	}

	repositorio := NewRepositorioPostgres(pool)

	// Testa a consulta utilizando um UUID sem perfil.
	t.Run("perfil inexistente", func(t *testing.T) {
		_, err := repositorio.ConsultarPerfil(
			ctx,
			"00000000-0000-4000-8000-000000000000",
		)

		if !errors.Is(err, ErrPerfilNaoEncontrado) {
			t.Fatalf("esperado ErrPerfilNaoEncontrado; recebido: %v", err)
		}
	})

	// Se houver usuário de teste cadastrado, consulta-o também.
	usuarioID := os.Getenv("TEST_PROFILE_USER_ID")
	if usuarioID == "" {
		t.Log("sem usuário de teste para validar perfil existente")
		return
	}

	t.Run("perfil existente", func(t *testing.T) {
		resultado, err := repositorio.ConsultarPerfil(
			ctx,
			usuarioID,
		)
		if err != nil {
			t.Fatalf("consultar perfil existente: %v", err)
		}

		if resultado.ID != usuarioID {
			t.Fatal("identificador retornado é diferente")
		}

		if resultado.TipoConta != ContaCPF &&
			resultado.TipoConta != ContaCNPJ {
			t.Fatal("tipo de conta inválido")
		}

		if resultado.Email == "" {
			t.Fatal("e-mail não retornado")
		}
	})
}

// Executar com um banco de testes
// $segredo = Read-Host "URL do PostgreSQL de testes" -AsSecureString

// $env:TEST_DATABASE_URL = [System.Net.NetworkCredential]::new("", $segredo).Password

// go test ./internal/perfil/... -run TestRepositorioPostgresIntegracao -v -count=1

// Remove-Item Env:TEST_DATABASE_URL
