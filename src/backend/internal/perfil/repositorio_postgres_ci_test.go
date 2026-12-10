package perfil

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/usuarios"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Testa o perfil somente no PostgreSQL local descartavel da CI.
// Nunca utilizar credenciais do Supabase remoto.
func TestIntegracaoPerfilPostgres(t *testing.T) {
	url := strings.TrimSpace(os.Getenv("BEMPROXIMO_TEST_DATABASE_URL"))
	if url == "" {
		t.Skip("BEMPROXIMO_TEST_DATABASE_URL nao configurada")
	}

	if os.Getenv("BEMPROXIMO_TEST_DB_CONFIRM") != "sim" {
		t.Fatal("teste exige BEMPROXIMO_TEST_DB_CONFIRM=sim")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(), 60*time.Second,
	)
	defer cancel()

	config, err := pgxpool.ParseConfig(url)
	if err != nil {
		t.Fatal("URL de teste PostgreSQL invalida")
	}

	// Protecao contra conexao remota acidental.
	host := config.ConnConfig.Host
	if host != "localhost" &&
		host != "127.0.0.1" &&
		host != "::1" {
		t.Fatalf("teste permitido somente em localhost: %q", host)
	}

	pool, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		t.Fatalf("criar pool PostgreSQL: %v", err)
	}
	defer pool.Close()

	// Confirma o nome do banco antes de qualquer escrita.
	var nomeBanco string
	err = pool.QueryRow(
		ctx, "SELECT current_database()",
	).Scan(&nomeBanco)

	if err != nil {
		t.Fatalf("identificar banco: %v", err)
	}

	if nomeBanco != "bemproximo_ci" {
		t.Fatalf(
			"escrita bloqueada: banco inesperado %q",
			nomeBanco,
		)
	}

	repo := NewRepositorioPostgres(pool)
	servico := NovoServico(repo)

	t.Run("CPF: GET, PATCH e telefone null", func(t *testing.T) {
		id := criarIdentidadeFicticiaPerfilCI(t, ctx, pool)

		cadastro := usuarios.Cadastro{
			TipoConta: usuarios.ContaCPF,
			Telefone:  ponteiroTextoPerfilCI("31999998888"),
			DadosCPF: &usuarios.DadosCPF{
				NomeCompleto: "Ana Costa",
				CPF:          "52998224725",
			},
			Endereco: enderecoFicticioPerfilCI(),
		}

		err := usuarios.NovoRepositorioPostgres(pool).Criar(
			ctx,
			auth.Identity{
				UserID: id,
				Email:  emailIdentidadePerfilCI(id),
			},
			cadastro,
		)

		// Adiciona um segundo endereço ao mesmo usuário.
		// A RF01 já criou o primeiro endereço no cadastro.
		_, err = pool.Exec(ctx, `
	INSERT INTO public.endereco (
		usuario_id,
		cep,
		logradouro,
		numero,
		bairro,
		cidade,
		estado
	)
	VALUES ($1::uuid, $2, $3, $4, $5, $6, $7)
`,
			id,
			"30140071",
			"Rua dos Timbiras",
			"120",
			"Funcionários",
			"Belo Horizonte",
			"MG",
		)

		if err != nil {
			t.Fatalf("criar segundo endereço: %v", err)
		}

		if err != nil {
			t.Fatalf("RF01 nao criou perfil CPF: %v", err)
		}

		testarFotosPerfilCI(t, ctx, repo, id)
		antes, err := repo.ConsultarPerfil(ctx, id)
		if err != nil {
			t.Fatalf("GET CPF: %v", err)
		}

		// Verifica se a API recuperou os dois endereços.
		if len(antes.Enderecos) != 2 {
			t.Fatalf(
				"esperados 2 endereços, recebidos %d",
				len(antes.Enderecos),
			)
		}

		ceps := make(map[string]bool)

		for _, endereco := range antes.Enderecos {
			if endereco.ID == "" {
				t.Fatal("endereço sem UUID")
			}

			ceps[endereco.CEP] = true
		}

		if !ceps["30130009"] || !ceps["30140071"] {
			t.Fatalf(
				"endereços incompletos ou incorretos: %+v",
				antes.Enderecos,
			)
		}

		// O endereço do cadastro é o principal e vem primeiro (#227).
		if !antes.Enderecos[0].Principal ||
			antes.Enderecos[0].CEP != "30130009" ||
			antes.Enderecos[1].Principal ||
			antes.Endereco.CEP != "30130009" {
			t.Fatalf("endereço principal incorreto: %+v", antes.Enderecos)
		}

		if antes.ID != id ||
			antes.TipoConta != ContaCPF ||
			antes.DadosCPF == nil ||
			antes.DadosCPF.NomeCompleto != "Ana Costa" ||
			antes.Endereco.Cidade != "Belo Horizonte" {
			t.Fatalf("perfil CPF incorreto: %+v", antes)
		}

		depois, err := servico.AtualizarPerfil(
			ctx,
			id,
			[]byte(`{
				"nome_completo":"Ana Maria Costa",
				"telefone":null
			}`),
		)
		if err != nil {
			t.Fatalf("PATCH CPF: %v", err)
		}

		if depois.DadosCPF == nil ||
			depois.DadosCPF.NomeCompleto != "Ana Maria Costa" ||
			depois.Telefone != nil {
			t.Fatalf("PATCH CPF incorreto: %+v", depois)
		}

		// Nova consulta comprova que os dados foram gravados.
		persistido, err := repo.ConsultarPerfil(ctx, id)
		if err != nil {
			t.Fatalf("reconsultar CPF: %v", err)
		}

		if persistido.DadosCPF == nil ||
			persistido.DadosCPF.NomeCompleto != "Ana Maria Costa" ||
			persistido.Telefone != nil ||
			persistido.AtualizadoEm.Before(antes.AtualizadoEm) {
			t.Fatalf("dados CPF nao persistiram: %+v", persistido)
		}

		// Email nao pode ser alterado pelo PATCH.
		_, err = servico.AtualizarPerfil(
			ctx, id,
			[]byte(`{"email":"outro@example.org"}`),
		)
		if !errors.Is(err, ErrPatchInvalido) {
			t.Fatalf("email deveria ser proibido: %v", err)
		}
	})

	t.Run("CNPJ institucional", func(t *testing.T) {
		id := criarIdentidadeFicticiaPerfilCI(t, ctx, pool)

		cadastro := usuarios.Cadastro{
			TipoConta: usuarios.ContaCNPJ,
			DadosCNPJ: &usuarios.DadosCNPJ{
				RazaoSocial:  "Associacao Esperanca",
				NomeFantasia: "Esperanca",
				CNPJ:         "11444777000161",
			},
			Instituicao: &usuarios.Instituicao{
				TipoInstituicao: "ONG",
				NomeResponsavel: "Maria Silva",
			},
			Endereco: enderecoFicticioPerfilCI(),
		}

		err := usuarios.NovoRepositorioPostgres(pool).Criar(
			ctx,
			auth.Identity{
				UserID: id,
				Email:  emailIdentidadePerfilCI(id),
			},
			cadastro,
		)
		if err != nil {
			t.Fatalf("RF01 nao criou instituicao: %v", err)
		}

		testarFotosPerfilCI(t, ctx, repo, id)
		antes, err := repo.ConsultarPerfil(ctx, id)
		if err != nil {
			t.Fatalf("GET institucional: %v", err)
		}

		if antes.DadosCNPJ == nil ||
			antes.Instituicao == nil ||
			antes.Instituicao.NomeResponsavel != "Maria Silva" {
			t.Fatalf("instituicao incompleta: %+v", antes)
		}

		atualizado, err := servico.AtualizarPerfil(
			ctx, id,
			[]byte(`{
				"razao_social":"Instituto Solidariedade",
				"nome_fantasia":"Rede Solidaria",
				"instituicao":{
					"tipo_instituicao":"ONG",
					"nome_responsavel":"Maria Souza"
				}
			}`),
		)
		if err != nil {
			t.Fatalf("PATCH institucional: %v", err)
		}

		if atualizado.DadosCNPJ == nil ||
			atualizado.DadosCNPJ.RazaoSocial != "Instituto Solidariedade" ||
			atualizado.DadosCNPJ.NomeFantasia != "Rede Solidaria" ||
			atualizado.Instituicao == nil ||
			atualizado.Instituicao.NomeResponsavel != "Maria Souza" {
			t.Fatalf("instituicao atualizada incorretamente: %+v", atualizado)
		}

		persistido, err := repo.ConsultarPerfil(ctx, id)
		if err != nil ||
			persistido.Instituicao == nil ||
			persistido.Instituicao.NomeResponsavel != "Maria Souza" {
			t.Fatalf(
				"responsavel nao foi persistido: %+v, %v",
				persistido, err,
			)
		}
	})

	t.Run("Rollback: telefone invalido desfaz nome", func(t *testing.T) {
		id := criarIdentidadeFicticiaPerfilCI(t, ctx, pool)

		cadastro := usuarios.Cadastro{
			TipoConta: usuarios.ContaCPF,
			DadosCPF: &usuarios.DadosCPF{
				NomeCompleto: "Pedro Alves",
				CPF:          "11144477735",
			},
			Endereco: enderecoFicticioPerfilCI(),
		}

		err := usuarios.NovoRepositorioPostgres(pool).Criar(
			ctx,
			auth.Identity{
				UserID: id,
				Email:  emailIdentidadePerfilCI(id),
			},
			cadastro,
		)
		if err != nil {
			t.Fatalf("criar perfil de rollback: %v", err)
		}

		novoNome := "Pedro Henrique Alves"

		// Acessamos diretamente o repositorio para provocar
		// um erro de VARCHAR(20) depois da alteracao do nome.
		// O servico normalmente impediria esse telefone invalido.
		telefoneGrande := strings.Repeat("9", 21)

		_, err = repo.AtualizarPerfil(
			ctx,
			id,
			AtualizacaoValidada{
				NomeCompleto:      &novoNome,
				TelefoneInformado: true,
				Telefone:          &telefoneGrande,
			},
		)

		if err == nil {
			t.Fatal("esperado erro para provocar rollback")
		}

		persistido, err := repo.ConsultarPerfil(ctx, id)

		if err != nil ||
			persistido.DadosCPF == nil ||
			persistido.DadosCPF.NomeCompleto != "Pedro Alves" {
			t.Fatalf(
				"rollback nao preservou o nome anterior: %+v, %v",
				persistido, err,
			)
		}
	})

	t.Run("Perfil inexistente", func(t *testing.T) {
		id := uuidFicticioPerfilCI(t)

		_, err := repo.ConsultarPerfil(ctx, id)

		if !errors.Is(err, ErrPerfilNaoEncontrado) {
			t.Fatalf(
				"esperado ErrPerfilNaoEncontrado, obtido %v",
				err,
			)
		}
	})
}

func enderecoFicticioPerfilCI() usuarios.Endereco {
	return usuarios.Endereco{
		CEP:        "30130009",
		Logradouro: "Avenida Afonso Pena",
		Numero:     "500",
		Bairro:     "Centro",
		Cidade:     "Belo Horizonte",
		Estado:     "MG",
	}
}

func ponteiroTextoPerfilCI(s string) *string {
	return &s
}

func uuidFicticioPerfilCI(t *testing.T) string {
	t.Helper()

	var b [16]byte

	if _, err := rand.Read(b[:]); err != nil {
		t.Fatal(err)
	}

	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80

	return fmt.Sprintf(
		"%x-%x-%x-%x-%x",
		b[0:4], b[4:6], b[6:8], b[8:10], b[10:16],
	)
}

func emailIdentidadePerfilCI(id string) string {
	return "perfil-" +
		strings.ReplaceAll(id, "-", "") +
		"@example.org"
}

func criarIdentidadeFicticiaPerfilCI(
	t *testing.T,
	ctx context.Context,
	pool *pgxpool.Pool,
) string {
	t.Helper()

	id := uuidFicticioPerfilCI(t)

	_, err := pool.Exec(
		ctx,
		"INSERT INTO auth.users (id, email) VALUES ($1::uuid, $2)",
		id,
		emailIdentidadePerfilCI(id),
	)
	if err != nil {
		t.Fatalf("criar identidade ficticia: %v", err)
	}

	// Limpeza mesmo quando o subteste falhar.
	t.Cleanup(func() {
		cleanupCtx, cancel := context.WithTimeout(
			context.Background(),
			10*time.Second,
		)
		defer cancel()

		// ON DELETE CASCADE remove o perfil e suas
		// especializacoes relacionadas.
		_, err := pool.Exec(
			cleanupCtx,
			"DELETE FROM auth.users WHERE id = $1::uuid",
			id,
		)
		if err != nil {
			t.Errorf("limpar perfil ficticio: %v", err)
		}
	})

	return id
}
