package enderecos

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

// Testa os endereços somente no PostgreSQL local descartável da CI.
// Nunca utilizar credenciais do Supabase remoto.
func TestIntegracaoEnderecosPostgres(t *testing.T) {
	url := strings.TrimSpace(os.Getenv("BEMPROXIMO_TEST_DATABASE_URL"))
	if url == "" {
		t.Skip("BEMPROXIMO_TEST_DATABASE_URL nao configurada")
	}
	if os.Getenv("BEMPROXIMO_TEST_DB_CONFIRM") != "sim" {
		t.Fatal("teste exige BEMPROXIMO_TEST_DB_CONFIRM=sim")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
	defer cancel()

	config, err := pgxpool.ParseConfig(url)
	if err != nil {
		t.Fatal("URL de teste PostgreSQL invalida")
	}
	host := config.ConnConfig.Host
	if host != "localhost" && host != "127.0.0.1" && host != "::1" {
		t.Fatalf("teste permitido somente em localhost: %q", host)
	}

	pool, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		t.Fatalf("criar pool PostgreSQL: %v", err)
	}
	defer pool.Close()

	var nomeBanco string
	if err := pool.QueryRow(ctx, "SELECT current_database()").Scan(&nomeBanco); err != nil {
		t.Fatalf("identificar banco: %v", err)
	}
	if nomeBanco != "bemproximo_ci" {
		t.Fatalf("escrita bloqueada: banco inesperado %q", nomeBanco)
	}

	servico := NovoServico(NovoRepositorioPostgres(pool))

	segundo := []byte(`{"cep":"30140071","logradouro":"Rua dos Timbiras","numero":"120",
		"bairro":"Funcionários","cidade":"Belo Horizonte","estado":"MG"}`)

	t.Run("cadastro cria o principal e o novo entra depois", func(t *testing.T) {
		id := criarPerfilEnderecoCI(t, ctx, pool)

		lista, err := servico.Listar(ctx, id)
		if err != nil || len(lista) != 1 || !lista[0].Principal {
			t.Fatalf("endereço do cadastro deveria ser principal: %+v %v", lista, err)
		}

		novo, err := servico.Criar(ctx, id, segundo)
		if err != nil {
			t.Fatalf("criar: %v", err)
		}
		if novo.Principal || novo.ID == "" || novo.CEP != "30140071" {
			t.Fatalf("novo endereço incorreto: %+v", novo)
		}

		lista, err = servico.Listar(ctx, id)
		if err != nil || len(lista) != 2 || !lista[0].Principal || lista[1].ID != novo.ID {
			t.Fatalf("ordem incorreta: %+v %v", lista, err)
		}
	})

	t.Run("troca o principal sem deixar dois", func(t *testing.T) {
		id := criarPerfilEnderecoCI(t, ctx, pool)
		novo, err := servico.Criar(ctx, id, segundo)
		if err != nil {
			t.Fatalf("criar: %v", err)
		}

		principal, err := servico.DefinirPrincipal(ctx, id, novo.ID)
		if err != nil || !principal.Principal {
			t.Fatalf("definir principal: %+v %v", principal, err)
		}
		// Repetir não muda nada.
		if _, err := servico.DefinirPrincipal(ctx, id, novo.ID); err != nil {
			t.Fatalf("repetir principal: %v", err)
		}

		var principais int
		if err := pool.QueryRow(ctx,
			`SELECT COUNT(*) FROM public.endereco WHERE usuario_id = $1::uuid AND principal`, id,
		).Scan(&principais); err != nil || principais != 1 {
			t.Fatalf("esperado 1 principal, obtido %d (%v)", principais, err)
		}

		lista, _ := servico.Listar(ctx, id)
		if lista[0].ID != novo.ID {
			t.Fatalf("principal deveria vir primeiro: %+v", lista)
		}
	})

	t.Run("edita e limpa coordenadas quando o local muda", func(t *testing.T) {
		id := criarPerfilEnderecoCI(t, ctx, pool)
		lista, _ := servico.Listar(ctx, id)
		alvo := lista[0].ID

		if _, err := pool.Exec(ctx,
			`UPDATE public.endereco SET latitude = -19.93, longitude = -43.93 WHERE id = $1::uuid`, alvo,
		); err != nil {
			t.Fatalf("preparar coordenadas: %v", err)
		}

		// Só o complemento: coordenadas continuam.
		if _, err := servico.Atualizar(ctx, id, alvo, []byte(`{"complemento":"Casa 2"}`)); err != nil {
			t.Fatalf("editar complemento: %v", err)
		}
		var temCoordenada bool
		_ = pool.QueryRow(ctx, `SELECT latitude IS NOT NULL FROM public.endereco WHERE id = $1::uuid`, alvo).
			Scan(&temCoordenada)
		if !temCoordenada {
			t.Fatal("mudar só o complemento não deveria apagar coordenadas")
		}

		editado, err := servico.Atualizar(ctx, id, alvo, []byte(`{"numero":"999","complemento":null}`))
		if err != nil || editado.Numero != "999" || editado.Complemento != nil || !editado.Principal {
			t.Fatalf("editar: %+v %v", editado, err)
		}
		_ = pool.QueryRow(ctx, `SELECT latitude IS NOT NULL FROM public.endereco WHERE id = $1::uuid`, alvo).
			Scan(&temCoordenada)
		if temCoordenada {
			t.Fatal("mudar o número deveria apagar coordenadas antigas")
		}
	})

	t.Run("endereço de outra pessoa é inexistente", func(t *testing.T) {
		dono := criarPerfilEnderecoCI(t, ctx, pool)
		outro := criarPerfilEnderecoCI(t, ctx, pool)
		lista, _ := servico.Listar(ctx, dono)
		alheio := lista[0].ID

		if _, err := servico.Atualizar(ctx, outro, alheio, []byte(`{"numero":"1"}`)); !errors.Is(err, ErrEnderecoNaoEncontrado) {
			t.Fatalf("editar alheio: %v", err)
		}
		if _, err := servico.DefinirPrincipal(ctx, outro, alheio); !errors.Is(err, ErrEnderecoNaoEncontrado) {
			t.Fatalf("principal alheio: %v", err)
		}
		if pertence, err := servico.PertenceAoUsuario(ctx, outro, alheio); pertence || err != nil {
			t.Fatalf("pertence alheio: %v %v", pertence, err)
		}
		if pertence, err := servico.PertenceAoUsuario(ctx, dono, alheio); !pertence || err != nil {
			t.Fatalf("pertence dono: %v %v", pertence, err)
		}

		// O endereço do dono continua intacto.
		depois, _ := servico.Listar(ctx, dono)
		if depois[0].Numero != lista[0].Numero || !depois[0].Principal {
			t.Fatalf("endereço do dono mudou: %+v", depois)
		}
	})

	t.Run("limite de endereços", func(t *testing.T) {
		id := criarPerfilEnderecoCI(t, ctx, pool)
		for i := 1; i < LimiteEnderecosPorUsuario; i++ {
			if _, err := servico.Criar(ctx, id, segundo); err != nil {
				t.Fatalf("criar %d: %v", i, err)
			}
		}
		if _, err := servico.Criar(ctx, id, segundo); !errors.Is(err, ErrLimiteEnderecos) {
			t.Fatalf("esperado ErrLimiteEnderecos, obtido %v", err)
		}
	})

	t.Run("só conta ATIVA opera endereços", func(t *testing.T) {
		for _, status := range []string{"EXCLUSAO_SOLICITADA", "EXCLUIDA"} {
			id := criarPerfilEnderecoCI(t, ctx, pool)
			lista, _ := servico.Listar(ctx, id)
			if _, err := pool.Exec(ctx,
				`UPDATE public.usuario SET status = $2::public.status_conta WHERE id = $1::uuid`, id, status,
			); err != nil {
				t.Fatalf("preparar status %s: %v", status, err)
			}

			if _, err := servico.Listar(ctx, id); !errors.Is(err, ErrContaExcluida) {
				t.Fatalf("%s listar: %v", status, err)
			}
			if _, err := servico.Criar(ctx, id, segundo); !errors.Is(err, ErrContaExcluida) {
				t.Fatalf("%s criar: %v", status, err)
			}
			if _, err := servico.Atualizar(ctx, id, lista[0].ID, []byte(`{"numero":"1"}`)); !errors.Is(err, ErrContaExcluida) {
				t.Fatalf("%s atualizar: %v", status, err)
			}
			if _, err := servico.DefinirPrincipal(ctx, id, lista[0].ID); !errors.Is(err, ErrContaExcluida) {
				t.Fatalf("%s principal: %v", status, err)
			}
		}
	})

	t.Run("perfil inexistente", func(t *testing.T) {
		id := uuidFicticioEnderecoCI(t)
		if _, err := servico.Listar(ctx, id); !errors.Is(err, ErrPerfilNaoEncontrado) {
			t.Fatalf("listar: %v", err)
		}
		if _, err := servico.Criar(ctx, id, segundo); !errors.Is(err, ErrPerfilNaoEncontrado) {
			t.Fatalf("criar: %v", err)
		}
	})
}

func criarPerfilEnderecoCI(t *testing.T, ctx context.Context, pool *pgxpool.Pool) string {
	t.Helper()

	id := uuidFicticioEnderecoCI(t)
	email := "enderecos-" + strings.ReplaceAll(id, "-", "") + "@example.org"

	if _, err := pool.Exec(ctx,
		"INSERT INTO auth.users (id, email) VALUES ($1::uuid, $2)", id, email,
	); err != nil {
		t.Fatalf("criar identidade ficticia: %v", err)
	}
	t.Cleanup(func() {
		cleanupCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		// ON DELETE CASCADE remove perfil e endereços.
		if _, err := pool.Exec(cleanupCtx, "DELETE FROM auth.users WHERE id = $1::uuid", id); err != nil {
			t.Errorf("limpar perfil ficticio: %v", err)
		}
	})

	err := usuarios.NovoRepositorioPostgres(pool).Criar(ctx,
		auth.Identity{UserID: id, Email: email},
		usuarios.Cadastro{
			TipoConta: usuarios.ContaCPF,
			DadosCPF:  &usuarios.DadosCPF{NomeCompleto: "Ana Costa", CPF: cpfFicticioCI(t)},
			Endereco: usuarios.Endereco{
				CEP: "30130009", Logradouro: "Avenida Afonso Pena", Numero: "500",
				Bairro: "Centro", Cidade: "Belo Horizonte", Estado: "MG",
			},
		},
	)
	if err != nil {
		t.Fatalf("criar perfil: %v", err)
	}
	return id
}

func uuidFicticioEnderecoCI(t *testing.T) string {
	t.Helper()
	var b [16]byte
	if _, err := rand.Read(b[:]); err != nil {
		t.Fatal(err)
	}
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:16])
}

// cpfFicticioCI gera um CPF válido aleatório (o CPF é único no banco).
func cpfFicticioCI(t *testing.T) string {
	t.Helper()
	var b [9]byte
	if _, err := rand.Read(b[:]); err != nil {
		t.Fatal(err)
	}
	digitos := make([]int, 0, 11)
	for _, v := range b {
		digitos = append(digitos, int(v)%10)
	}
	for _, tamanho := range []int{9, 10} {
		soma := 0
		for i := 0; i < tamanho; i++ {
			soma += digitos[i] * (tamanho + 1 - i)
		}
		resto := soma * 10 % 11
		if resto == 10 {
			resto = 0
		}
		digitos = append(digitos, resto)
	}
	var cpf strings.Builder
	for _, d := range digitos {
		cpf.WriteByte(byte('0' + d))
	}
	return cpf.String()
}
