package oportunidades

import (
	"context"
	"errors"
	"os"
	"reflect"
	"strings"
	"testing"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/jackc/pgx/v5/pgxpool"
)

func TestIntegracaoPerfilInstitucionalPostgres(t *testing.T) {
	url := strings.TrimSpace(os.Getenv("BEMPROXIMO_TEST_DATABASE_URL"))
	if url == "" {
		t.Skip("BEMPROXIMO_TEST_DATABASE_URL ausente")
	}
	if os.Getenv("BEMPROXIMO_TEST_DB_CONFIRM") != "sim" {
		t.Fatal("BEMPROXIMO_TEST_DB_CONFIRM=sim obrigatório")
	}
	config, err := pgxpool.ParseConfig(url)
	if err != nil {
		t.Fatal(err)
	}
	if config.ConnConfig.Host != "localhost" && config.ConnConfig.Host != "127.0.0.1" && config.ConnConfig.Host != "::1" {
		t.Fatal("teste permitido apenas no PostgreSQL local")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 40*time.Second)
	defer cancel()
	pool, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	var db string
	if err := pool.QueryRow(ctx, "SELECT current_database()").Scan(&db); err != nil || db != "bemproximo_ci" {
		t.Fatalf("banco de testes inesperado: %s, erro %v", db, err)
	}

	const instituicaoID = "550e8400-e29b-41d4-a716-44665544e961"
	const avaliadorID = "550e8400-e29b-41d4-a716-44665544e962"
	const publicacaoID = "550e8400-e29b-41d4-a716-44665544e963"
	const avaliacaoID = "550e8400-e29b-41d4-a716-44665544e964"
	exec := func(query string, args ...any) {
		t.Helper()
		if _, err := pool.Exec(ctx, query, args...); err != nil {
			t.Fatalf("montar fixture: %v", err)
		}
	}
	defer func() {
		limpeza, fim := context.WithTimeout(context.Background(), 10*time.Second)
		defer fim()
		_, _ = pool.Exec(limpeza, "DELETE FROM public.avaliacao WHERE id=$1::uuid", avaliacaoID)
		_, _ = pool.Exec(limpeza, "DELETE FROM auth.users WHERE id=$1::uuid", instituicaoID)
		_, _ = pool.Exec(limpeza, "DELETE FROM auth.users WHERE id=$1::uuid", avaliadorID)
	}()
	exec("INSERT INTO auth.users(id,email) VALUES ($1::uuid,$2),($3::uuid,$4)",
		instituicaoID, "perfilinstitucional-ong@example.org", avaliadorID, "perfilinstitucional-review@example.org")
	exec("INSERT INTO public.usuario(id,email,status) VALUES ($1::uuid,$2,'ATIVA'),($3::uuid,$4,'ATIVA')",
		instituicaoID, "perfilinstitucional-ong@example.org", avaliadorID, "perfilinstitucional-review@example.org")
	exec("INSERT INTO public.usuario_cnpj(usuario_id,cnpj,razao_social,nome_fantasia) VALUES ($1::uuid,$2,$3,$4)",
		instituicaoID, "11444777000161", "Razão Social Privada", "Associação de Testes")
	exec("INSERT INTO public.instituicao(usuario_cnpj_id,tipo_instituicao,nome_responsavel) VALUES ($1::uuid,'ONG',$2)",
		instituicaoID, "Nome Privado")
	exec("INSERT INTO public.endereco(usuario_id,cep,logradouro,numero,bairro,cidade,estado) VALUES ($1::uuid,$2,$3,$4,$5,$6,$7)",
		instituicaoID, "30130009", "Rua Privada", "123", "Centro", "Belo Horizonte", "MG")
	exec("INSERT INTO public.publicacao(id,usuario_id,titulo,descricao) VALUES ($1::uuid,$2::uuid,$3,$4)",
		publicacaoID, instituicaoID, "Campanha de Teste", "Descrição pública")
	var inicioCampanha, fimCampanha string
	if err := pool.QueryRow(ctx, "SELECT ((statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date-1)::text, ((statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date+1)::text").Scan(&inicioCampanha, &fimCampanha); err != nil {
		t.Fatal(err)
	}
	exec("INSERT INTO public.campanha(publicacao_id,inicio,fim,forma_entrega) VALUES ($1::uuid,$2::date,$3::date,$4)",
		publicacaoID, inicioCampanha, fimCampanha, "Entrega local")
	exec("INSERT INTO public.avaliacao(id,avaliador_id,avaliado_id,nota,comentario) VALUES ($1::uuid,$2::uuid,$3::uuid,5,$4)",
		avaliacaoID, avaliadorID, instituicaoID, "Experiência verdadeira no banco")

	exec("INSERT INTO public.perfil_foto(usuario_id,caminho) VALUES ($1::uuid,$2)", instituicaoID, instituicaoID+"/550e8400-e29b-41d4-a716-446655440001.png")
	repo := NovoRepositorio(pool)
	perfil, err := repo.ConsultarPerfilInstitucional(ctx, instituicaoID)
	if err != nil {
		t.Fatalf("consultar instituição: %v", err)
	}
	if perfil.FotoPerfil == nil || *perfil.FotoPerfil != "550e8400-e29b-41d4-a716-446655440001.png" {
		t.Fatalf("foto institucional ausente: %+v", perfil)
	}
	if perfil.Nome != "Associação de Testes" || perfil.Tipo != "ONG" {
		t.Fatalf("nome/tipo institucional incorretos: %+v", perfil)
	}
	if strings.Contains(perfil.Localidade, "Rua Privada") || strings.Contains(perfil.Localidade, "123") ||
		!strings.Contains(perfil.Localidade, "Belo Horizonte") {
		t.Fatalf("localidade privada ou incorreta: %q", perfil.Localidade)
	}
	if len(perfil.Publicacoes) != 1 || perfil.Publicacoes[0].ID != publicacaoID ||
		perfil.Publicacoes[0].Tipo != "campanha" {
		t.Fatalf("publicações persistidas incorretas: %+v", perfil.Publicacoes)
	}
	if len(perfil.Avaliacoes) != 1 || perfil.Avaliacoes[0].ID != avaliacaoID ||
		perfil.Avaliacoes[0].Nota != 5 {
		t.Fatalf("avaliações persistidas incorretas: %+v", perfil.Avaliacoes)
	}
	// O principal vence a ordem de UUID; perfil e catálogo devem usar a mesma localidade.
	exec("UPDATE public.endereco SET principal=FALSE WHERE usuario_id=$1::uuid", instituicaoID)
	exec("INSERT INTO public.endereco(id,usuario_id,cep,logradouro,numero,bairro,cidade,estado,principal) VALUES ('ffffffff-ffff-4fff-afff-ffffffffffff',$1::uuid,'30140071','Outra Rua Privada','999','Funcionários','Belo Horizonte','MG',TRUE)", instituicaoID)
	perfil, err = repo.ConsultarPerfilInstitucional(ctx, instituicaoID)
	if err != nil || perfil.Localidade != "Funcionários, Belo Horizonte, MG" {
		t.Fatalf("principal não priorizado no perfil: %+v %v", perfil, err)
	}
	resumo, err := repo.Detalhar(ctx, instituicaoID, "instituicao")
	if err != nil || resumo.Local != perfil.Localidade {
		t.Fatalf("localidades divergentes: %+v %+v %v", resumo, perfil, err)
	}
	// Sem principal, usa o mesmo fallback determinístico do perfil da conta.
	exec("UPDATE public.endereco SET principal=FALSE WHERE usuario_id=$1::uuid", instituicaoID)
	exec("UPDATE public.endereco SET principal=TRUE WHERE usuario_id=$1::uuid AND bairro='Centro'", instituicaoID)
	perfil, err = repo.ConsultarPerfilInstitucional(ctx, instituicaoID)
	resumo, erroResumo := repo.Detalhar(ctx, instituicaoID, "instituicao")
	if err != nil || erroResumo != nil || perfil.Localidade != "Centro, Belo Horizonte, MG" || resumo.Local != perfil.Localidade {
		t.Fatalf("troca de principal não refletida: %+v %+v %v %v", perfil, resumo, err, erroResumo)
	}
	exec("UPDATE public.endereco SET principal=FALSE WHERE usuario_id=$1::uuid", instituicaoID)
	perfil, err = repo.ConsultarPerfilInstitucional(ctx, instituicaoID)
	resumo, erroResumo = repo.Detalhar(ctx, instituicaoID, "instituicao")
	if err != nil || erroResumo != nil || resumo.Local != perfil.Localidade {
		t.Fatalf("fallback divergente: %+v %+v %v %v", perfil, resumo, err, erroResumo)
	}

	// O filtro de envio pendente deve valer para todos os subtipos públicos.
	t.Run("visibilidade durante envio inicial", func(t *testing.T) {
		base, err := repo.ConsultarPerfilInstitucional(ctx, instituicaoID)
		if err != nil || base.TotalAvaliacoes != 1 || base.MediaAvaliacoes == nil || *base.MediaAvaliacoes != 5 {
			t.Fatalf("avaliações institucionais: %+v %v", base, err)
		}
		storage, err := publicacoes.NovoStorageFotos("https://storage.example.invalid", "sb_secret_apenas_teste")
		if err != nil {
			t.Fatal(err)
		}
		// FinalizarInicial só utiliza PostgreSQL; nenhuma chamada de Storage é feita.
		fotos := publicacoes.NovoServicoFotos(publicacoes.NovoRepositorioPostgres(pool), storage)
		for _, tipo := range []string{"oferta", "pedido", "campanha"} {
			t.Run(tipo, func(t *testing.T) {
				var id string
				if err := pool.QueryRow(ctx, `INSERT INTO public.publicacao(usuario_id,titulo,descricao)
					VALUES($1::uuid,'Publicação institucional','Descrição pública de teste') RETURNING id::text`, instituicaoID).Scan(&id); err != nil {
					t.Fatal(err)
				}
				defer exec("DELETE FROM public.publicacao WHERE id=$1::uuid", id)
				switch tipo {
				case "oferta":
					exec("INSERT INTO public.oferta(publicacao_id) VALUES($1::uuid)", id)
				case "pedido":
					exec("INSERT INTO public.necessidade(publicacao_id) VALUES($1::uuid)", id)
				case "campanha":
					exec("INSERT INTO public.campanha(publicacao_id,inicio,fim,forma_entrega) VALUES($1::uuid,$2::date,$3::date,'Entrega local')", id, inicioCampanha, fimCampanha)
				}
				conferir := func(visivel bool) {
					t.Helper()
					atual, err := repo.ConsultarPerfilInstitucional(ctx, instituicaoID)
					if err != nil {
						t.Fatal(err)
					}
					encontrada := false
					for _, p := range atual.Publicacoes {
						if p.ID == id {
							encontrada = true
							if p.Tipo != tipo {
								t.Fatalf("subtipo incorreto: %+v", p)
							}
						}
					}
					if encontrada != visivel {
						t.Fatalf("visibilidade=%v, esperado=%v: %+v", encontrada, visivel, atual.Publicacoes)
					}
					if atual.Nome != base.Nome || atual.Descricao != base.Descricao || atual.Tipo != base.Tipo || atual.Localidade != base.Localidade ||
						atual.TotalAvaliacoes != base.TotalAvaliacoes || atual.MediaAvaliacoes == nil || *atual.MediaAvaliacoes != *base.MediaAvaliacoes || !reflect.DeepEqual(atual.Avaliacoes, base.Avaliacoes) {
						t.Fatalf("campos públicos/avaliações alterados: %+v", atual)
					}
				}
				conferir(true) // fotos_pendentes=false por padrão: criação sem fotos.
				exec("UPDATE public.publicacao SET fotos_pendentes=TRUE WHERE id=$1::uuid", id)
				conferir(false)
				if _, err := fotos.FinalizarInicial(ctx, instituicaoID, id); err != nil {
					t.Fatal(err)
				}
				conferir(true)
				exec("UPDATE public.publicacao SET status='PAUSADA' WHERE id=$1::uuid", id)
				conferir(false)
				if tipo == "campanha" {
					exec("UPDATE public.publicacao SET status='ATIVA' WHERE id=$1::uuid", id)
					exec("UPDATE public.campanha SET fim=inicio WHERE publicacao_id=$1::uuid", id)
					conferir(false)
				}
			})
		}
	})

	// Mesmo sem o job de expiração, campanha vencida não pertence ao perfil público.
	exec("UPDATE public.campanha SET fim=inicio WHERE publicacao_id=$1::uuid", publicacaoID)
	perfil, err = repo.ConsultarPerfilInstitucional(ctx, instituicaoID)
	if err != nil || len(perfil.Publicacoes) != 0 || len(perfil.Avaliacoes) != 1 {
		t.Fatalf("campanha vencida exposta ou avaliações perdidas: %+v %v", perfil, err)
	}
	exec("UPDATE public.campanha SET fim=$2::date WHERE publicacao_id=$1::uuid", publicacaoID, fimCampanha)
	exec("UPDATE public.publicacao SET status='PAUSADA' WHERE id=$1::uuid", publicacaoID)
	perfil, err = repo.ConsultarPerfilInstitucional(ctx, instituicaoID)
	if err != nil || len(perfil.Publicacoes) != 0 {
		t.Fatalf("publicação pausada foi exposta: %+v, %v", perfil.Publicacoes, err)
	}
	exec("UPDATE public.usuario SET status='EXCLUSAO_SOLICITADA' WHERE id=$1::uuid", instituicaoID)
	if _, err = repo.ConsultarPerfilInstitucional(ctx, instituicaoID); !errors.Is(err, ErrNaoEncontrada) {
		t.Fatalf("instituição inativa deveria resultar 404, recebido %v", err)
	}
}
