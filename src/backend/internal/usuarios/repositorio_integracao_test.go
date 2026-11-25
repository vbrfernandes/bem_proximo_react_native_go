package usuarios

import (
	"context"
	"errors"
	"fmt"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/validacao"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Executar somente com uma base de DESENVOLVIMENTO:
// BEMPROXIMO_TEST_DATABASE_URL, BEMPROXIMO_TEST_AUTH_UUID,
// BEMPROXIMO_TEST_AUTH_EMAIL e BEMPROXIMO_TEST_DB_CONFIRM=sim.
// A transacao externa sempre e revertida; o repositorio usa savepoint aninhado.
func TestIntegracaoPostgresPersistencia(t *testing.T) {
	databaseURL := os.Getenv("BEMPROXIMO_TEST_DATABASE_URL")
	if databaseURL == "" {
		t.Skip("defina BEMPROXIMO_TEST_DATABASE_URL para o teste integrado")
	}
	if os.Getenv("BEMPROXIMO_TEST_DB_CONFIRM") != "sim" {
		t.Fatal("execute apenas em ambiente de desenvolvimento; defina BEMPROXIMO_TEST_DB_CONFIRM=sim")
	}

	identidade := auth.Identity{
		UserID: os.Getenv("BEMPROXIMO_TEST_AUTH_UUID"),
		Email:  os.Getenv("BEMPROXIMO_TEST_AUTH_EMAIL"),
	}
	if err := validarCadastro(identidade, cadastroCPF()); err != nil {
		t.Fatalf("identidade de teste ou cadastro invalido: %v", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 40*time.Second)
	defer cancel()

	pool, err := pgxpool.New(ctx, databaseURL)
	if err != nil {
		t.Fatalf("abrir conexao PostgreSQL: %v", err)
	}
	defer pool.Close()

	var authExiste, perfilExiste bool
	err = pool.QueryRow(ctx, `
		SELECT
			EXISTS (SELECT 1 FROM auth.users WHERE id = $1::uuid AND email = $2),
			EXISTS (SELECT 1 FROM public.usuario WHERE id = $1::uuid)
	`, identidade.UserID, identidade.Email).Scan(&authExiste, &perfilExiste)
	if err != nil {
		t.Fatalf("consultar identidade de teste: %v", err)
	}
	if !authExiste {
		t.Fatal("crie previamente uma identidade ficticia no Supabase Auth deste projeto de desenvolvimento")
	}
	if perfilExiste {
		t.Fatal("use identidade Auth de teste SEM perfil public.usuario existente")
	}

	t.Run("CPF e unicidade com rollback externo", func(t *testing.T) {
		outer := abrirTransacaoExterna(t, ctx, pool)
		defer outer.Rollback(context.Background())

		repo := &RepositorioPostgres{pool: outer}
		cadastro := cadastroCPF()
		cadastro.DadosCPF.CPF = cpfFicticioValido(time.Now().UnixNano())
		if !validacao.ValidarCPF(cadastro.DadosCPF.CPF) {
			t.Fatal("gerador CPF ficticio invalido")
		}

		consulta := NovaConsultaDocumentoPostgres(outer)
		documento := ""
		if cadastro.DadosCPF != nil {
			documento = cadastro.DadosCPF.CPF
		} else {
			documento = cadastro.DadosCNPJ.CNPJ
		}
		if ocupado, err := consulta.DocumentoEmUso(ctx, string(cadastro.TipoConta), documento); err != nil || ocupado {
			t.Fatalf("documento novo deve estar disponível: ocupado=%v erro=%v", ocupado, err)
		}
		if err := repo.Criar(ctx, identidade, cadastro); err != nil {
			t.Fatalf("persistir CPF na transacao: %v", err)
		}
		verificarRegistros(t, ctx, outer, identidade.UserID, 1, 1, 0, 0, 1)
		if ocupado, err := consulta.DocumentoEmUso(ctx, string(cadastro.TipoConta), documento); err != nil || !ocupado {
			t.Fatalf("documento persistido deve estar ocupado: ocupado=%v erro=%v", ocupado, err)
		}

		// Simula repeticao do mesmo POST e garante que a primeira escrita
		// permaneceu integra: a segunda transacao aninhada faz rollback.
		err := repo.Criar(ctx, identidade, cadastro)
		if !errors.Is(err, ErrPerfilJaExiste) {
			t.Fatalf("esperado ErrPerfilJaExiste, recebido %v", err)
		}
		verificarRegistros(t, ctx, outer, identidade.UserID, 1, 1, 0, 0, 1)
	})

	t.Run("CNPJ alfanumerico institucional", func(t *testing.T) {
		outer := abrirTransacaoExterna(t, ctx, pool)
		defer outer.Rollback(context.Background())

		cadastro := cadastroONG()
		repo := &RepositorioPostgres{pool: outer}
		consulta := NovaConsultaDocumentoPostgres(outer)
		documento := ""
		if cadastro.DadosCPF != nil {
			documento = cadastro.DadosCPF.CPF
		} else {
			documento = cadastro.DadosCNPJ.CNPJ
		}
		if ocupado, err := consulta.DocumentoEmUso(ctx, string(cadastro.TipoConta), documento); err != nil || ocupado {
			t.Fatalf("documento novo deve estar disponível: ocupado=%v erro=%v", ocupado, err)
		}
		if err := repo.Criar(ctx, identidade, cadastro); err != nil {
			t.Fatalf("persistir CNPJ institucional na transacao: %v", err)
		}
		verificarRegistros(t, ctx, outer, identidade.UserID, 1, 0, 1, 1, 1)
		if ocupado, err := consulta.DocumentoEmUso(ctx, string(cadastro.TipoConta), documento); err != nil || !ocupado {
			t.Fatalf("documento persistido deve estar ocupado: ocupado=%v erro=%v", ocupado, err)
		}

		var responsavel string
		err := outer.QueryRow(ctx, `
			SELECT nome_responsavel FROM public.instituicao
			WHERE usuario_cnpj_id = $1::uuid
		`, identidade.UserID).Scan(&responsavel)
		if err != nil || responsavel != "Maria Silva" {
			t.Fatalf("responsavel institucional: %q, erro: %v", responsavel, err)
		}
	})

	var restante bool
	if err := pool.QueryRow(ctx,
		"SELECT EXISTS (SELECT 1 FROM public.usuario WHERE id = $1::uuid)",
		identidade.UserID,
	).Scan(&restante); err != nil || restante {
		t.Fatalf("rollback externo deixou dados no banco: existe=%v, erro=%v", restante, err)
	}
}

// O pgx.Tx implementa Begin(ctx) com savepoint PostgreSQL.
// RepositorioPostgres.Criar chama Begin/Commit nesse savepoint,
// enquanto o teste conserva a transacao externa para posterior Rollback.
func abrirTransacaoExterna(t *testing.T, ctx context.Context, pool *pgxpool.Pool) pgx.Tx {
	t.Helper()
	tx, err := pool.Begin(ctx)
	if err != nil {
		t.Fatalf("iniciar transacao externa: %v", err)
	}
	return tx
}

func verificarRegistros(
	t *testing.T, ctx context.Context, tx pgx.Tx, id string,
	usuarios, cpfs, cnpjs, instituicoes, enderecos int,
) {
	t.Helper()
	tabelas := []struct {
		nome, consulta string
		esperado       int
	}{
		{"usuario", "SELECT count(*) FROM public.usuario WHERE id = $1::uuid", usuarios},
		{"usuario_cpf", "SELECT count(*) FROM public.usuario_cpf WHERE usuario_id = $1::uuid", cpfs},
		{"usuario_cnpj", "SELECT count(*) FROM public.usuario_cnpj WHERE usuario_id = $1::uuid", cnpjs},
		{"instituicao", "SELECT count(*) FROM public.instituicao WHERE usuario_cnpj_id = $1::uuid", instituicoes},
		{"endereco", "SELECT count(*) FROM public.endereco WHERE usuario_id = $1::uuid", enderecos},
	}
	for _, item := range tabelas {
		var n int
		if err := tx.QueryRow(ctx, item.consulta, id).Scan(&n); err != nil {
			t.Fatalf("consultar %s: %v", item.nome, err)
		}
		if n != item.esperado {
			t.Fatalf("%s: esperado %d registro(s), obtido %d", item.nome, item.esperado, n)
		}
	}
}

func cpfFicticioValido(semente int64) string {
	base := fmt.Sprintf("%09d", semente%1000000000)
	// Evita sequencias de digitos todos iguais e utiliza validacao oficial.
	if strings.Count(base, base[:1]) == len(base) {
		base = "123456789"
	}
	digito := func(valor string, pesoInicial int) int {
		soma := 0
		for i := 0; i < len(valor); i++ {
			soma += int(valor[i]-'0') * (pesoInicial - i)
		}
		resto := (soma * 10) % 11
		if resto == 10 {
			return 0
		}
		return resto
	}
	primeiro := digito(base, 10)
	segundo := digito(base+fmt.Sprint(primeiro), 11)
	return fmt.Sprintf("%s%d%d", base, primeiro, segundo)
}
