package publicacoes

import (
	"context"
	"errors"
	"fmt"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
)

func testarRecuperacaoFotos(t *testing.T, ctx context.Context, pool *pgxpool.Pool) {
	repo := NovoRepositorioPostgres(pool)
	storage := &storageFotosIntegracao{arquivos: make(map[string][]byte)}
	s := NovoServicoFotos(repo, storage)
	dono, outro := criarUsuarioCI(t, ctx, pool, "ATIVA"), criarUsuarioCI(t, ctx, pool, "ATIVA")
	p, _, err := NovoServico(repo).Criar(ctx, dono, []byte(fmt.Sprintf(`{"id":%q,"tipo":"OFERTA","titulo":"Fotos com retomada","descricao":"Publicação com envio inicial interrompido.","fotos_pendentes":true,"itens":[{"categoria_id":%q,"nome":"Roupas","quantidade":1,"unidade":"unidade"}]}`, novoUUID(t), categoriaValida)))
	if err != nil {
		t.Fatal(err)
	}
	dados, novos := gerarPNGTeste(t, 10), gerarPNGTeste(t, 30)
	chave := novoUUID(t)
	f, err := s.Adicionar(ContextoOperacaoFoto(ctx, chave, true), dono, p.ID, dados, chave)
	if err != nil {
		t.Fatal(err)
	}
	r, err := s.Reconciliar(ctx, dono, p.ID, chave, "adicionar", "")
	if err != nil || r.Estado != "CONFIRMADA" || r.Foto == nil || r.Foto.ID != f.ID {
		t.Fatalf("upload com resposta perdida: %+v %v", r, err)
	}
	if _, err := s.Reconciliar(ctx, outro, p.ID, chave, "adicionar", ""); !errors.Is(err, ErrPublicacaoPropriaNaoEncontrada) {
		t.Fatalf("reconciliação alheia: %v", err)
	}
	// Substituição confirmada, seguida de alteração de outra sessão. Repetir a
	// primeira chave não reexecuta o arquivo antigo nem sobrescreve a segunda.
	troca := novoUUID(t)
	a, err := s.Substituir(ContextoOperacaoFoto(ctx, troca, false), dono, p.ID, f.ID, novos)
	if err != nil {
		t.Fatal(err)
	}
	b, err := s.Substituir(ctx, dono, p.ID, f.ID, dados)
	if err != nil || a.CaminhoStorage == b.CaminhoStorage {
		t.Fatalf("alteração posterior: %v", err)
	}
	r, err = s.Reconciliar(ctx, dono, p.ID, troca, "substituir", f.ID)
	if err != nil || r.Foto == nil || r.Foto.ID != f.ID {
		t.Fatalf("reconciliar substituição: %+v %v", r, err)
	}
	if _, err := s.Substituir(ContextoOperacaoFoto(ctx, troca, false), dono, p.ID, f.ID, novos); err != nil {
		t.Fatal(err)
	}
	atuais, err := s.ListarProprias(ctx, dono, p.ID)
	if err != nil || len(atuais) != 1 || atuais[0].CaminhoStorage != b.CaminhoStorage {
		t.Fatalf("replay sobrescreveu outra sessão: %+v %v", atuais, err)
	}
	if _, err := s.Substituir(ContextoOperacaoFoto(ctx, troca, false), dono, p.ID, f.ID, dados); !errors.Is(err, ErrChaveFotoConflito) {
		t.Fatalf("conteúdo diferente na mesma chave: %v", err)
	}
	remocao := novoUUID(t)
	if err := s.Remover(ContextoOperacaoFoto(ctx, remocao, false), dono, p.ID, f.ID); err != nil {
		t.Fatal(err)
	}
	r, err = s.Reconciliar(ctx, dono, p.ID, remocao, "remover", f.ID)
	if err != nil || r.Estado != "CONFIRMADA" {
		t.Fatalf("remoção com resposta perdida: %+v %v", r, err)
	}
	if err := s.Remover(ContextoOperacaoFoto(ctx, remocao, false), dono, p.ID, f.ID); err != nil {
		t.Fatalf("replay remoção: %v", err)
	}
	// Registro antigo de inclusão continua consumido depois da remoção.
	if _, err := s.Adicionar(ctx, dono, p.ID, dados, chave); !errors.Is(err, ErrChaveFotoConflito) {
		t.Fatalf("recriou foto removida: %v", err)
	}
	r, err = s.Reconciliar(ctx, dono, p.ID, novoUUID(t), "remover", f.ID)
	if err != nil || r.Estado != "CONFIRMADA" {
		t.Fatalf("ausência autorizada: %+v %v", r, err)
	}
	// A reconciliação que não encontra persistência fecha a chave. Uma requisição
	// atrasada, mesmo já com reserva de Storage, não pode gravar depois dela.
	cancelada := novoUUID(t)
	_, _, _, err = s.reservarUpload(ctx, dono, p.ID, "", "png", cancelada, hashFoto(dados))
	if err != nil {
		t.Fatal(err)
	}
	r, err = s.Reconciliar(ctx, dono, p.ID, cancelada, "adicionar", "")
	if err != nil || r.Estado != "REJEITADA" {
		t.Fatalf("fechar chave ausente: %+v %v", r, err)
	}
	if _, err := s.Adicionar(ctx, dono, p.ID, dados, cancelada); !errors.Is(err, ErrOperacaoFotoRejeitada) {
		t.Fatalf("upload tardio: %v", err)
	}
	nova := novoUUID(t)
	outra, err := s.Adicionar(ctx, dono, p.ID, dados, nova)
	if err != nil {
		t.Fatal(err)
	}
	for _, op := range []string{"substituir", "remover"} {
		k := novoUUID(t)
		r, err := s.Reconciliar(ctx, dono, p.ID, k, op, outra.ID)
		if err != nil || r.Estado != "REJEITADA" {
			t.Fatalf("fechar %s: %+v %v", op, r, err)
		}
		c := ContextoOperacaoFoto(ctx, k, false)
		if op == "substituir" {
			_, err = s.Substituir(c, dono, p.ID, outra.ID, novos)
		} else {
			err = s.Remover(c, dono, p.ID, outra.ID)
		}
		if !errors.Is(err, ErrOperacaoFotoRejeitada) {
			t.Fatalf("%s tardia: %v", op, err)
		}
	}
	var rls, leituraAnon, escritaAuth bool
	if err := pool.QueryRow(ctx, `SELECT relrowsecurity,has_table_privilege('anon',oid,'SELECT'),has_table_privilege('authenticated',oid,'INSERT') FROM pg_class WHERE oid='public.publicacao_foto_operacao'::regclass`).Scan(&rls, &leituraAnon, &escritaAuth); err != nil || !rls || leituraAnon || escritaAuth {
		t.Fatalf("RLS/privilégios do diário: %v %v %v %v", rls, leituraAnon, escritaAuth, err)
	}
	// Retomar em outra sessão devolve a lista persistida e invalida qualquer
	// escrita antiga ainda não confirmada, mesmo anterior à reserva do arquivo.
	sessao, err := s.RetomarFotos(ctx, dono, p.ID)
	if err != nil || sessao.FotosVersao != 1 || !sessao.FotosPendentes || len(sessao.Fotos) != 1 {
		t.Fatalf("retomar sessão: %+v %v", sessao, err)
	}
	if _, err := s.RetomarFotos(ctx, outro, p.ID); !errors.Is(err, ErrPublicacaoPropriaNaoEncontrada) {
		t.Fatalf("retomada alheia: %v", err)
	}
	for _, op := range []string{"adicionar", "substituir", "remover", "finalizar"} {
		k := novoUUID(t)
		antiga := ContextoOperacaoFoto(ctx, k, op == "adicionar", 0)
		var err error
		switch op {
		case "adicionar":
			_, err = s.Adicionar(antiga, dono, p.ID, dados, k)
		case "substituir":
			_, err = s.Substituir(antiga, dono, p.ID, outra.ID, novos)
		case "remover":
			err = s.Remover(antiga, dono, p.ID, outra.ID)
		case "finalizar":
			_, err = s.FinalizarInicial(antiga, dono, p.ID)
		}
		if !errors.Is(err, ErrSessaoFotoConflito) {
			t.Fatalf("%s antiga alterou sessão mais recente: %v", op, err)
		}
	}
	chaveSessao := novoUUID(t)
	primeiraSessao := ContextoOperacaoFoto(ctx, chaveSessao, false, sessao.FotosVersao)
	if _, err := s.Substituir(primeiraSessao, dono, p.ID, outra.ID, novos); err != nil {
		t.Fatal(err)
	}
	sessao2, err := s.RetomarFotos(ctx, dono, p.ID)
	if err != nil {
		t.Fatal(err)
	}
	novaChave := novoUUID(t)
	ultima, err := s.Substituir(ContextoOperacaoFoto(ctx, novaChave, false, sessao2.FotosVersao), dono, p.ID, outra.ID, dados)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.Substituir(primeiraSessao, dono, p.ID, outra.ID, novos); err != nil {
		t.Fatal(err)
	}
	lista, err := s.ListarProprias(ctx, dono, p.ID)
	if err != nil || len(lista) != 1 || lista[0].CaminhoStorage != ultima.CaminhoStorage {
		t.Fatalf("replay antigo sobrescreveu edição nova: %+v %v", lista, err)
	}
	// Falha na finalização nunca deve tornar o anúncio público.
	if _, err := pool.Exec(ctx, `CREATE FUNCTION public.falha_finalizacao_fotos_teste() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF OLD.fotos_pendentes AND NOT NEW.fotos_pendentes THEN RAISE EXCEPTION 'falha de teste'; END IF; RETURN NEW; END $$;
 CREATE TRIGGER falha_finalizacao_fotos_teste BEFORE UPDATE ON public.publicacao FOR EACH ROW EXECUTE FUNCTION public.falha_finalizacao_fotos_teste()`); err != nil {
		t.Fatal(err)
	}
	_, falha := s.FinalizarInicial(ctx, dono, p.ID)
	if _, err := pool.Exec(ctx, `DROP TRIGGER falha_finalizacao_fotos_teste ON public.publicacao; DROP FUNCTION public.falha_finalizacao_fotos_teste()`); err != nil {
		t.Fatal(err)
	}
	if falha == nil {
		t.Fatal("finalização deveria falhar")
	}
	recuperada, err := repo.BuscarPropria(ctx, dono, p.ID)
	if err != nil || !recuperada.FotosPendentes {
		t.Fatalf("falha disponibilizou publicação: %+v %v", recuperada, err)
	}
	final, err := s.FinalizarInicial(ctx, dono, p.ID)
	if err != nil || final.FotosPendentes || len(final.Fotos) != 1 {
		t.Fatalf("finalização sem pendentes: %+v %v", final, err)
	}
	repetida, criada, err := repo.Criar(ctx, dono, NovaPublicacao{ID: p.ID, FotosPendentes: true})
	if err != nil || criada || repetida.FotosPendentes {
		t.Fatalf("repetição reabriu envio inicial: %+v %v", repetida, err)
	}
	// Uma chamada inicial antiga que só começa depois da finalização é rejeitada.
	tardia := novoUUID(t)
	if _, err := s.Adicionar(ContextoOperacaoFoto(ctx, tardia, true, final.FotosVersao), dono, p.ID, novos, tardia); !errors.Is(err, ErrOperacaoFotoRejeitada) {
		t.Fatalf("envio inicial após finalização: %v", err)
	}
}
