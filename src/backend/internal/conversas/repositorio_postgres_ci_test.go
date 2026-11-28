package conversas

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

// Testa conversas e mensagens somente no PostgreSQL local descartável da CI.
// Nunca utilizar credenciais do Supabase remoto.
func TestIntegracaoConversasPostgres(t *testing.T) {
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

	s := NovoServico(NovoRepositorioPostgres(pool))
	abrir := func(usuario, publicacao string) (Conversa, bool, error) {
		return s.Abrir(ctx, usuario, []byte(fmt.Sprintf(`{"publicacao_id":%q}`, publicacao)))
	}
	enviar := func(usuario, conversa, id, texto string) (Mensagem, bool, error) {
		return s.Enviar(ctx, usuario, conversa, []byte(fmt.Sprintf(`{"id":%q,"conteudo":%q}`, id, texto)))
	}

	t.Run("abre uma conversa por interessado e troca mensagens", func(t *testing.T) {
		dono := criarUsuarioCPF(t, ctx, pool, "Ana Dona")
		interessado := criarUsuarioCPF(t, ctx, pool, "Bia Interessada")
		publicacao := criarPublicacao(t, ctx, pool, dono, "Cesta básica para família")

		conversa, criada, err := abrir(interessado, publicacao)
		if err != nil || !criada {
			t.Fatalf("abrir: criada=%v err=%v", criada, err)
		}
		if conversa.Participante.UsuarioID != dono || conversa.Participante.Nome != "Ana Dona" ||
			conversa.Publicacao.Titulo != "Cesta básica para família" || conversa.Publicacao.Local != "Centro, Belo Horizonte" ||
			conversa.UltimaMensagem != nil || conversa.NaoLidas != 0 {
			t.Fatalf("conversa incorreta: %+v", conversa)
		}

		// Abrir de novo devolve a mesma conversa.
		denovo, criada, err := abrir(interessado, publicacao)
		if err != nil || criada || denovo.ID != conversa.ID {
			t.Fatalf("reabrir deveria devolver a mesma: criada=%v err=%v", criada, err)
		}

		// O dono não abre conversa sobre a própria publicação.
		if _, _, err := abrir(dono, publicacao); campos(t, err)["publicacao_id"] == "" {
			t.Fatalf("dono não deveria abrir conversa: %v", err)
		}

		id1 := novoUUID(t)
		m1, criada, err := enviar(interessado, conversa.ID, id1, "Oi! Ainda precisa?")
		if err != nil || !criada || m1.Lida || m1.UsuarioRemetenteID != interessado {
			t.Fatalf("enviar: %+v criada=%v err=%v", m1, criada, err)
		}
		// Reenvio com o mesmo id não duplica.
		repetida, criada, err := enviar(interessado, conversa.ID, id1, "Oi! Ainda precisa?")
		if err != nil || criada || repetida.ID != m1.ID {
			t.Fatalf("reenvio deveria devolver a mesma: criada=%v err=%v", criada, err)
		}
		if _, _, err := enviar(dono, conversa.ID, id1, "Outra coisa"); !errors.Is(err, ErrIDEmUso) {
			t.Fatalf("id de outra pessoa deveria dar conflito: %v", err)
		}
		if _, _, err := enviar(dono, conversa.ID, novoUUID(t), "Preciso sim, obrigada!"); err != nil {
			t.Fatalf("resposta do dono: %v", err)
		}

		// O dono vê a conversa com o nome do interessado e 1 não lida.
		listaDono, err := s.Listar(ctx, dono)
		if err != nil || len(listaDono) != 1 {
			t.Fatalf("lista do dono: %+v %v", listaDono, err)
		}
		if listaDono[0].Participante.Nome != "Bia Interessada" || listaDono[0].NaoLidas != 1 ||
			listaDono[0].UltimaMensagem == nil || listaDono[0].UltimaMensagem.Conteudo != "Preciso sim, obrigada!" {
			t.Fatalf("resumo do dono incorreto: %+v", listaDono[0])
		}

		// A mesma conversa buscada pelo id, vista por cada participante.
		unicaDono, err := s.Buscar(ctx, dono, conversa.ID)
		if err != nil || unicaDono.Participante.UsuarioID != interessado || unicaDono.NaoLidas != 1 {
			t.Fatalf("buscar pelo dono: %+v %v", unicaDono, err)
		}
		unicaInteressado, err := s.Buscar(ctx, interessado, strings.ToUpper(conversa.ID))
		if err != nil || unicaInteressado.Participante.UsuarioID != dono {
			t.Fatalf("buscar pelo interessado: %+v %v", unicaInteressado, err)
		}

		historico, err := s.ListarMensagens(ctx, dono, conversa.ID)
		if err != nil || len(historico) != 2 || historico[0].ID != m1.ID {
			t.Fatalf("histórico: %+v %v", historico, err)
		}

		if err := s.MarcarComoLidas(ctx, dono, conversa.ID); err != nil {
			t.Fatalf("marcar como lidas: %v", err)
		}
		listaDono, _ = s.Listar(ctx, dono)
		listaInteressado, _ := s.Listar(ctx, interessado)
		if listaDono[0].NaoLidas != 0 || listaInteressado[0].NaoLidas != 1 {
			t.Fatalf("não lidas: dono=%d interessado=%d", listaDono[0].NaoLidas, listaInteressado[0].NaoLidas)
		}
	})

	t.Run("terceiros não enxergam a conversa", func(t *testing.T) {
		dono := criarUsuarioCPF(t, ctx, pool, "Dono")
		interessado := criarUsuarioCPF(t, ctx, pool, "Interessado")
		intruso := criarUsuarioCPF(t, ctx, pool, "Intruso")
		conversa, _, err := abrir(interessado, criarPublicacao(t, ctx, pool, dono, "Doação de roupas"))
		if err != nil {
			t.Fatalf("abrir: %v", err)
		}

		if _, err := s.Buscar(ctx, intruso, conversa.ID); !errors.Is(err, ErrConversaNaoEncontrada) {
			t.Fatalf("buscar: %v", err)
		}
		if _, err := s.ListarMensagens(ctx, intruso, conversa.ID); !errors.Is(err, ErrConversaNaoEncontrada) {
			t.Fatalf("listar: %v", err)
		}
		if _, _, err := enviar(intruso, conversa.ID, novoUUID(t), "oi"); !errors.Is(err, ErrConversaNaoEncontrada) {
			t.Fatalf("enviar: %v", err)
		}
		if err := s.MarcarComoLidas(ctx, intruso, conversa.ID); !errors.Is(err, ErrConversaNaoEncontrada) {
			t.Fatalf("marcar: %v", err)
		}
		if lista, err := s.Listar(ctx, intruso); err != nil || len(lista) != 0 {
			t.Fatalf("intruso não deveria ver conversas: %+v %v", lista, err)
		}
	})

	t.Run("publicação encerrada, inexistente e contas inativas", func(t *testing.T) {
		dono := criarUsuarioCPF(t, ctx, pool, "Dono")
		interessado := criarUsuarioCPF(t, ctx, pool, "Interessado")
		publicacao := criarPublicacao(t, ctx, pool, dono, "Doação de livros")
		if _, err := pool.Exec(ctx, `UPDATE public.publicacao SET status = 'CANCELADA' WHERE id = $1::uuid`, publicacao); err != nil {
			t.Fatalf("cancelar: %v", err)
		}
		if _, _, err := abrir(interessado, publicacao); !errors.Is(err, ErrPublicacaoNaoEncontrada) {
			t.Fatalf("publicação cancelada: %v", err)
		}
		if _, _, err := abrir(interessado, novoUUID(t)); !errors.Is(err, ErrPublicacaoNaoEncontrada) {
			t.Fatalf("publicação inexistente: %v", err)
		}

		inativo := criarUsuarioCPF(t, ctx, pool, "Inativo")
		if _, err := pool.Exec(ctx,
			`UPDATE public.usuario SET status = 'EXCLUSAO_SOLICITADA'::public.status_conta WHERE id = $1::uuid`, inativo); err != nil {
			t.Fatalf("status: %v", err)
		}
		if _, err := s.Listar(ctx, inativo); !errors.Is(err, ErrContaInativa) {
			t.Fatalf("conta inativa: %v", err)
		}
	})

	t.Run("campanha vencida preserva conversa existente e impede nova", func(t *testing.T) {
		dono := criarUsuarioCPF(t, ctx, pool, "Dono")
		interessado := criarUsuarioCPF(t, ctx, pool, "Interessado")
		outro := criarUsuarioCPF(t, ctx, pool, "Outro")
		publicacao := criarPublicacao(t, ctx, pool, dono, "Campanha com prazo")
		if _, err := pool.Exec(ctx, "DELETE FROM public.necessidade WHERE publicacao_id=$1::uuid", publicacao); err != nil {
			t.Fatal(err)
		}
		if _, err := pool.Exec(ctx, `
			INSERT INTO public.campanha(publicacao_id,inicio,fim,forma_entrega)
			VALUES ($1::uuid, (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date-1, (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date, 'Entrega local')`, publicacao); err != nil {
			t.Fatal(err)
		}
		conversa, criada, err := abrir(interessado, publicacao)
		if err != nil || !criada {
			t.Fatalf("último dia deve permitir conversa: %v", err)
		}
		if _, err := pool.Exec(ctx, "UPDATE public.campanha SET fim=inicio WHERE publicacao_id=$1::uuid", publicacao); err != nil {
			t.Fatal(err)
		}
		if _, _, err := abrir(outro, publicacao); !errors.Is(err, ErrPublicacaoNaoEncontrada) {
			t.Fatalf("campanha vencida deve impedir nova conversa: %v", err)
		}
		reaberta, criada, err := abrir(interessado, publicacao)
		if err != nil || criada || reaberta.ID != conversa.ID {
			t.Fatalf("conversa existente não foi preservada: %v", err)
		}
		if _, _, err := enviar(interessado, conversa.ID, novoUUID(t), "Vamos concluir a entrega"); err != nil {
			t.Fatalf("mensagem em conversa existente: %v", err)
		}
	})

	t.Run("dois toques em Conversar ao mesmo tempo viram uma conversa", func(t *testing.T) {
		dono := criarUsuarioCPF(t, ctx, pool, "Dono")
		interessado := criarUsuarioCPF(t, ctx, pool, "Interessado")
		publicacao := criarPublicacao(t, ctx, pool, dono, "Campanha do agasalho")

		var grupo sync.WaitGroup
		ids := make([]string, 4)
		erros := make([]error, len(ids))
		for i := range ids {
			grupo.Add(1)
			go func(i int) {
				defer grupo.Done()
				c, _, err := abrir(interessado, publicacao)
				ids[i], erros[i] = c.ID, err
			}(i)
		}
		grupo.Wait()
		for i := range ids {
			if erros[i] != nil || ids[i] != ids[0] {
				t.Fatalf("aberturas simultâneas deveriam dar a mesma conversa: %v %v", ids, erros)
			}
		}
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

func criarUsuarioCPF(t *testing.T, ctx context.Context, pool *pgxpool.Pool, nome string) string {
	t.Helper()
	id := novoUUID(t)
	email := "conv-" + id[:8] + "@example.org"
	for _, comando := range []string{
		`INSERT INTO auth.users (id, email) VALUES ($1::uuid, $2)`,
		`INSERT INTO public.usuario (id, email) VALUES ($1::uuid, $2)`,
	} {
		if _, err := pool.Exec(ctx, comando, id, email); err != nil {
			t.Fatalf("criar usuário: %v", err)
		}
	}
	// CPF fictício (11 dígitos aleatórios) só para a linha existir.
	digitos := make([]byte, 11)
	if _, err := rand.Read(digitos); err != nil {
		t.Fatalf("gerar cpf: %v", err)
	}
	for i := range digitos {
		digitos[i] = '0' + digitos[i]%10
	}
	cpf := string(digitos)
	if _, err := pool.Exec(ctx,
		`INSERT INTO public.usuario_cpf (usuario_id, nome_completo, cpf) VALUES ($1::uuid, $2, $3)`,
		id, nome, cpf); err != nil {
		t.Fatalf("criar usuario_cpf: %v", err)
	}
	return id
}

func criarPublicacao(t *testing.T, ctx context.Context, pool *pgxpool.Pool, dono, titulo string) string {
	t.Helper()
	var endereco, publicacao string
	if err := pool.QueryRow(ctx, `
		INSERT INTO public.endereco (usuario_id, bairro, cidade, estado)
		VALUES ($1::uuid, 'Centro', 'Belo Horizonte', 'MG') RETURNING id::text`, dono).Scan(&endereco); err != nil {
		t.Fatalf("criar endereço: %v", err)
	}
	if err := pool.QueryRow(ctx, `
		INSERT INTO public.publicacao (usuario_id, endereco_id, titulo, descricao)
		VALUES ($1::uuid, $2::uuid, $3, 'Descrição de teste da publicação.') RETURNING id::text`,
		dono, endereco, titulo).Scan(&publicacao); err != nil {
		t.Fatalf("criar publicação: %v", err)
	}
	if _, err := pool.Exec(ctx,
		`INSERT INTO public.necessidade (publicacao_id, recorrente) VALUES ($1::uuid, FALSE)`, publicacao); err != nil {
		t.Fatalf("criar necessidade: %v", err)
	}
	return publicacao
}
