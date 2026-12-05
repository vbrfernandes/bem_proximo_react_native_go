package publicacoes

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"os"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Testa a criação de publicações somente no PostgreSQL local descartável da CI.
// Nunca utilizar credenciais do Supabase remoto.
func TestIntegracaoPublicacoesPostgres(t *testing.T) {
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

	t.Run("histórico privado fase A", func(t *testing.T) { testarHistorico(t, ctx, pool) })

	t.Run("fotos de publicações", func(t *testing.T) {
		testarFotosIntegracao(t, ctx, pool)
	})

	t.Run("reconciliação e finalização de fotos", func(t *testing.T) { testarRecuperacaoFotos(t, ctx, pool) })

	servico := NovoServico(NovoRepositorioPostgres(pool))

	t.Run("consulta privada inclui situações e isola proprietários", func(t *testing.T) {
		repo := NovoRepositorioPostgres(pool)
		dono := criarUsuarioCI(t, ctx, pool, "ATIVA")
		outro := criarUsuarioCI(t, ctx, pool, "ATIVA")
		vazia, err := repo.ListarProprias(ctx, outro)
		if err != nil || vazia == nil || len(vazia) != 0 {
			t.Fatalf("lista vazia: %+v %v", vazia, err)
		}
		for _, status := range []string{"ATIVA", "PAUSADA", "CONCLUIDA", "CANCELADA", "EXPIRADA"} {
			id := novoUUID(t)
			corpo := fmt.Sprintf(`{"id":%q,"tipo":"OFERTA","titulo":"Doação de arroz","descricao":"Tenho arroz sobrando para doar.","itens":[{"categoria_id":%q,"nome":"Arroz","quantidade":1,"unidade":"kg"}]}`, id, categoriaValida)
			if _, _, err := servico.Criar(ctx, dono, []byte(corpo)); err != nil {
				t.Fatal(err)
			}
			if _, err := pool.Exec(ctx, "UPDATE public.publicacao SET status = $2::public.status_publicacao WHERE id = $1::uuid", id, status); err != nil {
				t.Fatal(err)
			}
		}
		lista, err := repo.ListarProprias(ctx, dono)
		if err != nil || len(lista) != 5 {
			t.Fatalf("lista própria: %+v %v", lista, err)
		}
		situacoes := make(map[string]bool)
		for _, p := range lista {
			situacoes[p.Status] = true
			if p.Tipo != TipoOferta {
				t.Fatalf("tipo incorreto: %+v", p)
			}
		}
		if len(situacoes) != 5 {
			t.Fatalf("situações ausentes: %+v", situacoes)
		}
		vazia, err = repo.ListarProprias(ctx, outro)
		if err != nil || len(vazia) != 0 {
			t.Fatalf("vazamento de publicações: %+v %v", vazia, err)
		}
		inativo := criarUsuarioCI(t, ctx, pool, "EXCLUIDA")
		if _, err := repo.ListarProprias(ctx, inativo); !errors.Is(err, ErrContaInativa) {
			t.Fatalf("esperava conta inativa: %v", err)
		}
		if _, err := repo.ListarProprias(ctx, novoUUID(t)); !errors.Is(err, ErrPerfilNaoEncontrado) {
			t.Fatalf("esperava perfil ausente: %v", err)
		}
	})

	t.Run("detalhe edição e cancelamento privados", func(t *testing.T) {
		repo := NovoRepositorioPostgres(pool)
		dono := criarUsuarioCI(t, ctx, pool, "ATIVA")
		outro := criarUsuarioCI(t, ctx, pool, "ATIVA")
		id := novoUUID(t)
		dados := fmt.Sprintf(`"tipo":"OFERTA","titulo":"Doação de arroz","descricao":"Tenho arroz sobrando para doar.","itens":[{"categoria_id":%q,"nome":"Arroz","quantidade":1,"unidade":"kg"}]`, categoriaValida)
		if _, _, err := servico.Criar(ctx, dono, []byte(fmt.Sprintf(`{"id":%q,%s}`, id, dados))); err != nil {
			t.Fatal(err)
		}
		corpo := []byte("{" + strings.Replace(dados, `"quantidade":1`, `"quantidade":3`, 1) + "}")
		if _, err := repo.BuscarPropria(ctx, outro, id); !errors.Is(err, ErrPublicacaoPropriaNaoEncontrada) {
			t.Fatalf("detalhe alheio: %v", err)
		}
		if _, err := repo.AtualizarPropria(ctx, outro, id, corpo); !errors.Is(err, ErrPublicacaoPropriaNaoEncontrada) {
			t.Fatalf("edição alheia: %v", err)
		}
		if _, err := repo.CancelarPropria(ctx, outro, id); !errors.Is(err, ErrPublicacaoPropriaNaoEncontrada) {
			t.Fatalf("cancelamento alheio: %v", err)
		}
		pub, err := repo.AtualizarPropria(ctx, dono, id, corpo)
		if err != nil || len(pub.Itens) != 1 || pub.Itens[0].Quantidade != 3 {
			t.Fatalf("editar: %+v %v", pub, err)
		}
		pub, err = repo.BuscarPropria(ctx, dono, id)
		if err != nil || len(pub.Itens) != 1 || pub.Itens[0].Quantidade != 3 {
			t.Fatalf("persistência: %+v %v", pub, err)
		}
		var doacao string
		if err := pool.QueryRow(ctx, `INSERT INTO public.doacao (publicacao_id,doador_id,donatario_id)
			VALUES ($1::uuid,$2::uuid,$3::uuid) RETURNING id::text`, id, dono, outro).Scan(&doacao); err != nil {
			t.Fatal(err)
		}
		for _, status := range []string{"EM_NEGOCIACAO", "AGUARDANDO_ENTREGA", "AGUARDANDO_CONFIRMACAO", "CONCLUIDA", "CANCELADA"} {
			if _, err := pool.Exec(ctx, `UPDATE public.doacao SET status=$2::public.status_doacao WHERE id=$1::uuid`, doacao, status); err != nil {
				t.Fatal(err)
			}
			lista, err := repo.ListarProprias(ctx, dono)
			if err != nil || len(lista) != 1 {
				t.Fatalf("lista com doação: %+v %v", lista, err)
			}
			detalhe, err := repo.DetalharPropria(ctx, dono, id)
			esperado := status != "CONCLUIDA" && status != "CANCELADA"
			if err != nil || lista[0].DoacoesEmAndamento != esperado || detalhe.DoacoesEmAndamento != esperado || !lista[0].DoacoesVinculadas {
				t.Fatalf("status %s inconsistente: lista=%+v detalhe=%+v err=%v", status, lista[0], detalhe, err)
			}
		}
		if _, err := pool.Exec(ctx, `UPDATE public.doacao SET status='EM_NEGOCIACAO' WHERE id=$1::uuid`, doacao); err != nil {
			t.Fatal(err)
		}
		if _, err := repo.AtualizarPropria(ctx, dono, id, corpo); !errors.Is(err, ErrPublicacaoComDoacoes) {
			t.Fatalf("edição com doação: %v", err)
		}
		if _, err := repo.CancelarPropria(ctx, dono, id); !errors.Is(err, ErrPublicacaoComDoacoes) {
			t.Fatalf("cancelamento com doação: %v", err)
		}
		if _, err := pool.Exec(ctx, `UPDATE public.doacao SET status='CANCELADA' WHERE id=$1::uuid`, doacao); err != nil {
			t.Fatal(err)
		}
		motivo := "Mudança de planejamento"
		pub, err = repo.CancelarPropria(ctx, dono, id, &motivo)
		if err != nil || pub.Status != "CANCELADA" {
			t.Fatalf("cancelar: %+v %v", pub, err)
		}
		if _, err := repo.CancelarPropria(ctx, dono, id); err != nil {
			t.Fatalf("repetir cancelamento: %v", err)
		}
		detalhe, err := repo.DetalharPropria(ctx, dono, id)
		if err != nil || detalhe.MotivoCancelamento == nil || *detalhe.MotivoCancelamento != motivo || !detalhe.DoacoesVinculadas || detalhe.DoacoesEmAndamento {
			t.Fatalf("detalhe cancelado: %+v %v", detalhe, err)
		}
		if _, err := repo.AtualizarPropria(ctx, dono, id, corpo); !errors.Is(err, ErrSituacaoPublicacao) {
			t.Fatalf("edição cancelada: %v", err)
		}
	})

	t.Run("catálogo fixo com Outros por último", func(t *testing.T) {
		lista, err := servico.ListarCategorias(ctx)
		if err != nil {
			t.Fatalf("listar categorias: %v", err)
		}
		nomes := make(map[string]bool)
		for _, c := range lista {
			nomes[c.Nome] = true
		}
		for _, esperado := range []string{"Alimentos", "Roupas", "Higiene", "Educação", "Brinquedos", "Móveis", "Outros"} {
			if !nomes[esperado] {
				t.Errorf("faltou a categoria %q: %+v", esperado, lista)
			}
		}
		if lista[len(lista)-1].Nome != "Outros" {
			t.Fatalf("Outros deveria ser a última: %+v", lista)
		}
	})

	t.Run("necessidade com endereço, item reaproveitado e repetição sem duplicar", func(t *testing.T) {
		usuario := criarUsuarioCI(t, ctx, pool, "ATIVA")
		endereco := criarEnderecoCI(t, ctx, pool, usuario)
		id := novoUUID(t)

		corpo := fmt.Sprintf(`{"id":%q,"tipo":"NECESSIDADE","titulo":"Cesta básica para família",
			"descricao":"Precisamos de alimentos para o mês.","endereco_id":%q,"recorrente":true,
			"itens":[{"categoria_id":%q,"nome":"Arroz","quantidade":10,"unidade":"kg","prioridade":"ALTA"},
			         {"categoria_id":%q,"nome":"Sabonete","quantidade":5,"unidade":"un.","prioridade":"BAIXA"}]}`,
			id, endereco, categoriaValida, "c0a7e0a1-0000-4000-8000-000000000003")

		pub, criada, err := servico.Criar(ctx, usuario, []byte(corpo))
		if err != nil || !criada {
			t.Fatalf("criar necessidade: criada=%v err=%v", criada, err)
		}
		if pub.Tipo != TipoNecessidade || pub.Status != "ATIVA" || pub.EnderecoID == nil ||
			*pub.EnderecoID != endereco || pub.Recorrente == nil || !*pub.Recorrente || len(pub.Itens) != 2 {
			t.Fatalf("publicação incorreta: %+v", pub)
		}

		// Mesmo envio de novo: devolve a mesma publicação, sem duplicar.
		repetida, criada, err := servico.Criar(ctx, usuario, []byte(corpo))
		if err != nil || criada || repetida.ID != pub.ID || len(repetida.Itens) != 2 {
			t.Fatalf("repetição deveria devolver a existente: criada=%v err=%v %+v", criada, err, repetida)
		}
		contarLinhas(t, ctx, pool, `SELECT COUNT(*) FROM public.item_publicacao WHERE publicacao_id = $1::uuid`, pub.ID, 2)

		// Outro usuário digitando "  ARROZ " na mesma categoria reaproveita o item.
		outro := criarUsuarioCI(t, ctx, pool, "ATIVA")
		corpo2 := fmt.Sprintf(`{"id":%q,"tipo":"OFERTA","titulo":"Doação de arroz",
			"descricao":"Tenho arroz sobrando para doar.","itens":[{"categoria_id":%q,
			"nome":"  ARROZ ","quantidade":3,"unidade":"kg","condicao":"NOVO"}]}`,
			novoUUID(t), categoriaValida)
		oferta, _, err := servico.Criar(ctx, outro, []byte(corpo2))
		if err != nil {
			t.Fatalf("criar oferta: %v", err)
		}
		var arroz string
		for _, item := range pub.Itens {
			if item.Nome == "Arroz" {
				arroz = item.ItemID
			}
		}
		if oferta.Itens[0].ItemID != arroz || oferta.EnderecoID != nil || oferta.Tipo != TipoOferta {
			t.Fatalf("item deveria ser reaproveitado: %+v (arroz=%s)", oferta, arroz)
		}

		// Esse id já é do primeiro usuário: o outro recebe conflito.
		if _, _, err := servico.Criar(ctx, outro, []byte(corpo)); !errors.Is(err, ErrIDEmUso) {
			t.Fatalf("esperava ErrIDEmUso, veio %v", err)
		}
	})

	t.Run("campanha grava período e forma de entrega", func(t *testing.T) {
		usuario := criarUsuarioCI(t, ctx, pool, "ATIVA")
		hoje := time.Now().In(fusoBrasilia).Format("2006-01-02")
		corpo := fmt.Sprintf(`{"id":%q,"tipo":"CAMPANHA","titulo":"Campanha do agasalho",
			"descricao":"Arrecadação de agasalhos para o inverno.","inicio":%q,"fim":%q,
			"forma_entrega":"Retirada no ponto de coleta",
			"itens":[{"categoria_id":%q,"nome":"Agasalho","quantidade":50,"unidade":"peça"}]}`,
			novoUUID(t), hoje, hoje, "c0a7e0a1-0000-4000-8000-000000000002")
		pub, criada, err := servico.Criar(ctx, usuario, []byte(corpo))
		if err != nil || !criada {
			t.Fatalf("criar campanha: %v", err)
		}
		if pub.Tipo != TipoCampanha || pub.Inicio == nil || *pub.Inicio != hoje ||
			pub.FormaEntrega == nil || *pub.FormaEntrega != "Retirada no ponto de coleta" {
			t.Fatalf("campanha incorreta: %+v", pub)
		}
	})

	t.Run("detalhe de campanha e cancelamento respeitam prazo", func(t *testing.T) {
		repo := NovoRepositorioPostgres(pool)
		dono := criarUsuarioCI(t, ctx, pool, "ATIVA")
		hoje := time.Now().In(fusoBrasilia).Format("2006-01-02")
		for _, expirada := range []bool{false, true} {
			id := novoUUID(t)
			corpo := fmt.Sprintf(`{"id":%q,"tipo":"CAMPANHA","titulo":"Campanha de teste","descricao":"Arrecadação de alimentos para famílias.","inicio":%q,"fim":%q,"forma_entrega":"Ponto de coleta","itens":[{"categoria_id":%q,"nome":"Arroz","quantidade":10,"unidade":"kg"}]}`, id, hoje, hoje, categoriaValida)
			if _, _, err := servico.Criar(ctx, dono, []byte(corpo)); err != nil {
				t.Fatal(err)
			}
			detalhe, err := repo.DetalharPropria(ctx, dono, id)
			if err != nil || len(detalhe.Arrecadacao) != 1 || detalhe.Arrecadacao[0].Arrecadado != 0 {
				t.Fatalf("detalhe campanha: %+v %v", detalhe, err)
			}
			if expirada {
				if _, err := pool.Exec(ctx, `UPDATE public.campanha SET inicio=(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date-2, fim=(clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date-1 WHERE publicacao_id=$1::uuid`, id); err != nil {
					t.Fatal(err)
				}
				if _, err := repo.CancelarPropria(ctx, dono, id); !errors.Is(err, ErrSituacaoPublicacao) {
					t.Fatalf("cancelamento expirado: %v", err)
				}
				contarLinhas(t, ctx, pool, `SELECT count(*) FROM public.publicacao WHERE id=$1::uuid AND status='ATIVA'`, id, 1)
			} else {
				pub, err := repo.CancelarPropria(ctx, dono, id)
				if err != nil || pub.Status != "CANCELADA" {
					t.Fatalf("cancelar campanha válida: %+v %v", pub, err)
				}
			}
		}
	})

	t.Run("reenvio no dia seguinte devolve a campanha gravada no último dia", func(t *testing.T) {
		usuario := criarUsuarioCI(t, ctx, pool, "ATIVA")
		hoje := time.Now().In(fusoBrasilia).Format("2006-01-02")
		id := novoUUID(t)
		corpo := fmt.Sprintf(`{"id":%q,"tipo":"CAMPANHA","titulo":"Campanha do último dia",
			"descricao":"Campanha que termina hoje para testar o reenvio.","inicio":%q,"fim":%q,
			"forma_entrega":"Retirada no ponto de coleta",
			"itens":[{"categoria_id":%q,"nome":"Agasalho","quantidade":5,"unidade":"peça"}]}`,
			id, hoje, hoje, "c0a7e0a1-0000-4000-8000-000000000002")
		pub, criada, err := servico.Criar(ctx, usuario, []byte(corpo))
		if err != nil || !criada {
			t.Fatalf("criar campanha: criada=%v err=%v", criada, err)
		}

		// O app só reenvia no dia seguinte: o fim já está no passado.
		amanha := NovoServico(NovoRepositorioPostgres(pool))
		amanha.agora = func() time.Time { return time.Now().Add(24 * time.Hour) }

		repetida, criada, err := amanha.Criar(ctx, usuario, []byte(corpo))
		if err != nil || criada || repetida.ID != pub.ID {
			t.Fatalf("reenvio deveria devolver a gravada: criada=%v err=%v %+v", criada, err, repetida)
		}
		contarLinhas(t, ctx, pool, `SELECT COUNT(*) FROM public.publicacao WHERE id = $1::uuid`, id, 1)

		// Publicação nova com a mesma data continua recusada.
		novaComDataPassada := strings.Replace(corpo, id, novoUUID(t), 1)
		var erroCampos *ErroValidacao
		if _, _, err := amanha.Criar(ctx, usuario, []byte(novaComDataPassada)); !errors.As(err, &erroCampos) ||
			erroCampos.Campos["fim"] == "" {
			t.Fatalf("data no passado deveria dar erro em fim: %v", err)
		}

		// O id é de outra pessoa: conflito, não a publicação dela.
		outro := criarUsuarioCI(t, ctx, pool, "ATIVA")
		if _, _, err := amanha.Criar(ctx, outro, []byte(corpo)); !errors.Is(err, ErrIDEmUso) {
			t.Fatalf("esperava ErrIDEmUso, veio %v", err)
		}

		// Erro em outro campo além da data: continua 422, sem consultar o envio.
		comOutroErro := strings.Replace(corpo, `"Campanha do último dia"`, `""`, 1)
		if _, _, err := amanha.Criar(ctx, usuario, []byte(comOutroErro)); !errors.As(err, &erroCampos) ||
			erroCampos.Campos["titulo"] == "" {
			t.Fatalf("título vazio deveria continuar recusado: %v", err)
		}
	})

	t.Run("mudança de status da conta e publicação não se cruzam", func(t *testing.T) {
		usuario := criarUsuarioCI(t, ctx, pool, "ATIVA")

		// Uma transação muda o status (como a exclusão da conta) e ainda não terminou.
		tx, err := pool.Begin(ctx)
		if err != nil {
			t.Fatalf("iniciar transação: %v", err)
		}
		defer func() { _ = tx.Rollback(ctx) }()
		if _, err := tx.Exec(ctx,
			`UPDATE public.usuario SET status = 'EXCLUSAO_SOLICITADA'::public.status_conta WHERE id = $1::uuid`,
			usuario); err != nil {
			t.Fatalf("mudar status: %v", err)
		}

		corpo := fmt.Sprintf(`{"id":%q,"tipo":"OFERTA","titulo":"Doação durante exclusão",
			"descricao":"Publicação enviada durante a exclusão da conta.",
			"itens":[{"categoria_id":%q,"nome":"Arroz","quantidade":1,"unidade":"kg"}]}`,
			novoUUID(t), categoriaValida)
		resultado := make(chan error, 1)
		go func() {
			_, _, err := servico.Criar(ctx, usuario, []byte(corpo))
			resultado <- err
		}()

		// A publicação espera a mudança de status terminar.
		select {
		case err := <-resultado:
			t.Fatalf("a publicação não deveria terminar antes da mudança de status: %v", err)
		case <-time.After(300 * time.Millisecond):
		}

		if err := tx.Commit(ctx); err != nil {
			t.Fatalf("confirmar mudança de status: %v", err)
		}
		select {
		case err := <-resultado:
			if !errors.Is(err, ErrContaInativa) {
				t.Fatalf("depois da exclusão a publicação deveria ser recusada: %v", err)
			}
		case <-time.After(10 * time.Second):
			t.Fatal("a publicação ficou presa esperando a mudança de status")
		}
		contarLinhas(t, ctx, pool, `SELECT COUNT(*) FROM public.publicacao WHERE usuario_id = $1::uuid`, usuario, 0)
	})

	t.Run("endereço de outra pessoa e categoria inexistente não gravam nada", func(t *testing.T) {
		usuario := criarUsuarioCI(t, ctx, pool, "ATIVA")
		outro := criarUsuarioCI(t, ctx, pool, "ATIVA")
		enderecoAlheio := criarEnderecoCI(t, ctx, pool, outro)

		id := novoUUID(t)
		corpo := fmt.Sprintf(`{"id":%q,"tipo":"OFERTA","titulo":"Doação de arroz",
			"descricao":"Tenho arroz sobrando para doar.","endereco_id":%q,
			"itens":[{"categoria_id":%q,"nome":"Arroz","quantidade":1,"unidade":"kg"}]}`,
			id, enderecoAlheio, categoriaValida)
		_, _, err := servico.Criar(ctx, usuario, []byte(corpo))
		var erroCampos *ErroValidacao
		if !errors.As(err, &erroCampos) || erroCampos.Campos["endereco_id"] == "" {
			t.Fatalf("esperava erro em endereco_id, veio %v", err)
		}
		contarLinhas(t, ctx, pool, `SELECT COUNT(*) FROM public.publicacao WHERE id = $1::uuid`, id, 0)

		corpo = fmt.Sprintf(`{"id":%q,"tipo":"OFERTA","titulo":"Doação de arroz",
			"descricao":"Tenho arroz sobrando para doar.",
			"itens":[{"categoria_id":%q,"nome":"Arroz","quantidade":1,"unidade":"kg"}]}`,
			id, "c0a7e0a1-0000-4000-8000-0000000000ff")
		_, _, err = servico.Criar(ctx, usuario, []byte(corpo))
		if !errors.As(err, &erroCampos) || erroCampos.Campos["itens[0].categoria_id"] == "" {
			t.Fatalf("esperava erro em itens[0].categoria_id, veio %v", err)
		}
		contarLinhas(t, ctx, pool, `SELECT COUNT(*) FROM public.publicacao WHERE id = $1::uuid`, id, 0)
	})

	t.Run("só conta ATIVA publica", func(t *testing.T) {
		for _, status := range []string{"EXCLUSAO_SOLICITADA", "EXCLUIDA"} {
			usuario := criarUsuarioCI(t, ctx, pool, status)
			corpo := fmt.Sprintf(`{"id":%q,"tipo":"OFERTA","titulo":"Doação de arroz",
				"descricao":"Tenho arroz sobrando para doar.",
				"itens":[{"categoria_id":%q,"nome":"Arroz","quantidade":1,"unidade":"kg"}]}`,
				novoUUID(t), categoriaValida)
			if _, _, err := servico.Criar(ctx, usuario, []byte(corpo)); !errors.Is(err, ErrContaInativa) {
				t.Fatalf("%s: esperava ErrContaInativa, veio %v", status, err)
			}
		}
		if _, _, err := servico.Criar(ctx, novoUUID(t), []byte(fmt.Sprintf(`{"id":%q,"tipo":"OFERTA",
			"titulo":"Doação de arroz","descricao":"Tenho arroz sobrando para doar.",
			"itens":[{"categoria_id":%q,"nome":"Arroz","quantidade":1,"unidade":"kg"}]}`,
			novoUUID(t), categoriaValida))); !errors.Is(err, ErrPerfilNaoEncontrado) {
			t.Fatalf("esperava ErrPerfilNaoEncontrado, veio %v", err)
		}
	})

	t.Run("item novo digitado ao mesmo tempo por duas pessoas vira um só", func(t *testing.T) {
		nome := "Item concorrente " + novoUUID(t)[:8]
		usuarios := make([]string, 4)
		ids := make([]string, len(usuarios))
		for i := range usuarios {
			usuarios[i] = criarUsuarioCI(t, ctx, pool, "ATIVA")
			ids[i] = novoUUID(t)
		}
		var grupo sync.WaitGroup
		erros := make([]error, len(usuarios))
		for i, usuario := range usuarios {
			grupo.Add(1)
			go func(i int, usuario string) {
				defer grupo.Done()
				corpo := fmt.Sprintf(`{"id":%q,"tipo":"OFERTA","titulo":"Doação concorrente",
					"descricao":"Teste de concorrência na criação.",
					"itens":[{"categoria_id":%q,"nome":%q,"quantidade":1,"unidade":"un."}]}`,
					ids[i], "c0a7e0a1-0000-4000-8000-000000000007", nome)
				_, _, erros[i] = servico.Criar(ctx, usuario, []byte(corpo))
			}(i, usuario)
		}
		grupo.Wait()
		for i, err := range erros {
			if err != nil {
				t.Fatalf("criação %d falhou: %v", i, err)
			}
		}
		contarLinhas(t, ctx, pool, `SELECT COUNT(*) FROM public.item WHERE LOWER(nome) = LOWER($1)`, nome, 1)
	})
}

func novoUUID(t *testing.T) string {
	t.Helper()
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		t.Fatalf("gerar uuid: %v", err)
	}
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:])
}

func criarUsuarioCI(t *testing.T, ctx context.Context, pool *pgxpool.Pool, status string) string {
	t.Helper()
	id := novoUUID(t)
	email := "pub-" + id[:8] + "@example.org"
	if _, err := pool.Exec(ctx, `INSERT INTO auth.users (id, email) VALUES ($1::uuid, $2)`, id, email); err != nil {
		t.Fatalf("criar auth.users: %v", err)
	}
	if _, err := pool.Exec(ctx, `INSERT INTO public.usuario (id, email) VALUES ($1::uuid, $2)`, id, email); err != nil {
		t.Fatalf("criar usuario: %v", err)
	}
	if status != "ATIVA" {
		if _, err := pool.Exec(ctx,
			`UPDATE public.usuario SET status = $2::public.status_conta WHERE id = $1::uuid`,
			id, status); err != nil {
			t.Fatalf("mudar status: %v", err)
		}
	}
	return id
}

func criarEnderecoCI(t *testing.T, ctx context.Context, pool *pgxpool.Pool, usuario string) string {
	t.Helper()
	var id string
	err := pool.QueryRow(ctx, `
		INSERT INTO public.endereco (usuario_id, bairro, cidade, estado)
		VALUES ($1::uuid, 'Centro', 'Belo Horizonte', 'MG')
		RETURNING id::text`, usuario).Scan(&id)
	if err != nil {
		t.Fatalf("criar endereço: %v", err)
	}
	return id
}

func contarLinhas(t *testing.T, ctx context.Context, pool *pgxpool.Pool, consulta, arg string, esperado int) {
	t.Helper()
	var n int
	if err := pool.QueryRow(ctx, consulta, arg).Scan(&n); err != nil {
		t.Fatalf("contar linhas: %v", err)
	}
	if n != esperado {
		t.Fatalf("esperava %d linhas, veio %d (%s)", esperado, n, consulta)
	}
}
