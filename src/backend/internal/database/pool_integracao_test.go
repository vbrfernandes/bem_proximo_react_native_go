package database

import (
	"context"
	"os"
	"testing"
	"time"
)

// TestIntegracaoPostgresInfra usa apenas o PostgreSQL de desenvolvimento/CI.
// Nao consulta o Supabase remoto nem grava dados de usuario.
func TestIntegracaoPostgresInfra(t *testing.T) {
	databaseURL := os.Getenv("BEMPROXIMO_TEST_DATABASE_URL")
	if databaseURL == "" {
		t.Skip("BEMPROXIMO_TEST_DATABASE_URL nao configurada")
	}
	if os.Getenv("BEMPROXIMO_TEST_DB_CONFIRM") != "sim" {
		t.Fatal("confirme o uso exclusivo de banco de desenvolvimento")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	pool, err := NewPool(ctx, databaseURL)
	if err != nil {
		t.Fatal("nao foi possivel configurar o pool de teste")
	}
	defer pool.Close()

	if err := CheckConnection(ctx, pool); err != nil {
		t.Fatal("PostgreSQL de teste nao respondeu ao ping")
	}

	var valor int
	if err := pool.QueryRow(ctx, "SELECT $1::integer", 42).Scan(&valor); err != nil {
		t.Fatal("consulta parametrizada falhou")
	}
	if valor != 42 {
		t.Fatalf("resultado incorreto da consulta: %d", valor)
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		t.Fatal("nao foi possivel iniciar transacao de teste")
	}
	if _, err := tx.Exec(ctx, "SELECT $1::integer", 1); err != nil {
		_ = tx.Rollback(context.Background())
		t.Fatal("consulta na transacao falhou")
	}
	if err := tx.Rollback(ctx); err != nil {
		t.Fatal("rollback da transacao de teste falhou")
	}
}
