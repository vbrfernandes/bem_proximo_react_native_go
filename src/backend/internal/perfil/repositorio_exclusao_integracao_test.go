package perfil

import (
	"context"
	"errors"
	"os"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Teste exclusivo do PostgreSQL descartavel do GitHub Actions.
// Nao executa chamadas ao Supabase Auth real.
func TestIntegracaoExclusaoLogicaPostgres(t *testing.T) {
	if os.Getenv("GITHUB_ACTIONS") != "true" {
		t.Skip("teste reservado ao GitHub Actions")
	}

	url := os.Getenv("BEMPROXIMO_TEST_DATABASE_URL")
	if url == "" {
		t.Skip("banco de integracao nao configurado")
	}

	if os.Getenv("BEMPROXIMO_TEST_DB_CONFIRM") != "sim" {
		t.Fatal("confirmacao do banco de teste ausente")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(), 30*time.Second,
	)
	defer cancel()

	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)

	// Impede que o teste execute em outro banco.
	var nomeBanco string
	if err := pool.QueryRow(ctx,
		"SELECT current_database()",
	).Scan(&nomeBanco); err != nil {
		t.Fatal(err)
	}
	if nomeBanco != "bemproximo_ci" {
		t.Fatal("banco nao autorizado para este teste")
	}

	const id = "550e8400-e29b-41d4-a716-446655440001"

	// A identidade ficticia ja deve existir no bootstrap da CI.
	var existeAuth, existePerfil bool
	err = pool.QueryRow(ctx, `
		SELECT
			EXISTS (SELECT 1 FROM auth.users WHERE id = $1::uuid),
			EXISTS (SELECT 1 FROM public.usuario WHERE id = $1::uuid)
	`, id).Scan(&existeAuth, &existePerfil)
	if err != nil {
		t.Fatal(err)
	}
	if !existeAuth || existePerfil {
		t.Fatal("fixture de integracao em estado inesperado")
	}

	_, err = pool.Exec(ctx, `
		INSERT INTO public.usuario (id, email)
		VALUES ($1::uuid, 'ana@example.org')
	`, id)
	if err != nil {
		t.Fatalf("criar perfil ficticio: %v", err)
	}

	// Remove somente o perfil ficticio criado neste teste.
	t.Cleanup(func() {
		limpezaCtx, cancelar := context.WithTimeout(
			context.Background(), 5*time.Second,
		)
		defer cancelar()

		if _, err := pool.Exec(limpezaCtx,
			"DELETE FROM public.usuario WHERE id = $1::uuid",
			id,
		); err != nil {
			t.Errorf("limpar fixture de teste: %v", err)
		}
	})

	repositorio := NewRepositorioPostgres(pool)

	verificarEstado := func(esperado string, excluido bool) {
		t.Helper()

		var status string
		var possuiData bool

		err := pool.QueryRow(ctx, `
			SELECT status::text, excluido_em IS NOT NULL
			FROM public.usuario
			WHERE id = $1::uuid
		`, id).Scan(&status, &possuiData)
		if err != nil {
			t.Fatal(err)
		}

		if status != esperado || possuiData != excluido {
			t.Fatalf(
				"status=%s, excluido_em preenchido=%v",
				status, possuiData,
			)
		}
	}

	// Uma conta ativa nao pode ser concluida diretamente.
	if err := repositorio.ConcluirExclusao(ctx, id); err == nil {
		t.Fatal("conclusao direta de conta ativa deveria falhar")
	}
	verificarEstado("ATIVA", false)

	// Registra a solicitacao.
	jaPendente, err := repositorio.SolicitarExclusao(ctx, id)
	if err != nil {
		t.Fatal(err)
	}
	if jaPendente {
		t.Fatal("primeira solicitacao nao deve ser tratada como retomada")
	}
	verificarEstado("EXCLUSAO_SOLICITADA", false)

	// Repetir a solicitacao nao deve causar erro.
	jaPendente, err = repositorio.SolicitarExclusao(ctx, id)
	if err != nil {
		t.Fatal(err)
	}
	if !jaPendente {
		t.Fatal("solicitacao repetida deve identificar a pendencia")
	}

	// Simula o sucesso administrativo no Supabase:
	// somente a etapa PostgreSQL e exercitada aqui.
	if err := repositorio.ConcluirExclusao(ctx, id); err != nil {
		t.Fatal(err)
	}
	verificarEstado("EXCLUIDA", true)

	// A conclusao tambem deve ser idempotente.
	if err := repositorio.ConcluirExclusao(ctx, id); err != nil {
		t.Fatal(err)
	}

	// Nao permite uma nova solicitacao para conta excluida.
	if _, err := repositorio.SolicitarExclusao(ctx, id); !errors.Is(err, ErrContaExcluida) {
		t.Fatalf("esperado ErrContaExcluida: %v", err)
	}

	// Confirma que a identidade Auth nao foi removida.
	err = pool.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1 FROM auth.users WHERE id = $1::uuid
		)
	`, id).Scan(&existeAuth)
	if err != nil || !existeAuth {
		t.Fatal("identidade Auth deveria ser preservada")
	}
}
