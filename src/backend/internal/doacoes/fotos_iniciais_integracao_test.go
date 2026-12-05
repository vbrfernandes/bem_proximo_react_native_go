package doacoes

import (
	"bytes"
	"context"
	"errors"
	"image"
	"image/png"
	"runtime"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/conversas"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/oportunidades"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type storageInicialTeste struct{ entrou, liberar chan struct{} }

func (s *storageInicialTeste) Enviar(ctx context.Context, _ string, _ []byte) error {
	if s.entrou != nil {
		close(s.entrou)
		select {
		case <-s.liberar:
		case <-ctx.Done():
			return ctx.Err()
		}
	}
	return nil
}
func (*storageInicialTeste) Remover(context.Context, string) error { return nil }
func (*storageInicialTeste) Baixar(context.Context, string) ([]byte, error) {
	return nil, errors.New("não utilizado")
}

// Observa o bloqueio real no PostgreSQL; a sincronização não depende de sleeps.
func esperarBloqueioFoto(t *testing.T, ctx context.Context, db *pgxpool.Pool, sql string) {
	t.Helper()
	for {
		var bloqueada bool
		err := db.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE datname=current_database() AND pid<>pg_backend_pid() AND wait_event_type='Lock' AND query LIKE $1)`, sql).Scan(&bloqueada)
		if err != nil {
			t.Fatal(err)
		}
		if bloqueada {
			return
		}
		runtime.Gosched()
	}
}

func testarFotosIniciaisDoacao(t *testing.T, ctx context.Context, db *pgxpool.Pool,
	dono, outro string, criar func(string, int, ...bool) publicacoes.Publicacao,
	abrir func(string, string) string, inicio func(string, publicacoes.Publicacao, int) Inicio) {
	repo := publicacoes.NovoRepositorioPostgres(db)
	fotos := publicacoes.NovoServicoFotos(repo, &storageInicialTeste{})
	doacoes := NovoRepositorio(db)
	for _, tipo := range []string{"OFERTA", "NECESSIDADE", "CAMPANHA"} {
		t.Run(tipo, func(t *testing.T) {
			p := criar(tipo, 10, true)
			if !p.FotosPendentes {
				t.Fatal("criação não persistiu o envio inicial")
			}
			publico := oportunidades.NovoRepositorio(db)
			modalidade := map[string]string{"OFERTA": "oferta", "NECESSIDADE": "pedido", "CAMPANHA": "campanha"}[tipo]
			if _, err := publico.Detalhar(ctx, p.ID, modalidade); !errors.Is(err, oportunidades.ErrNaoEncontrada) {
				t.Fatalf("detalhe expôs envio pendente: %v", err)
			}
			pagina, err := publico.Listar(ctx, oportunidades.Filtros{Tipo: modalidade, Busca: p.Titulo, Ordem: "recentes", Pagina: 1, Limite: 100})
			if err != nil {
				t.Fatal(err)
			}
			for _, item := range pagina.Dados {
				if item.ID == p.ID {
					t.Fatal("listagem expôs envio pendente")
				}
			}
			privadas, err := repo.ListarProprias(ctx, dono)
			if err != nil {
				t.Fatal(err)
			}
			encontrada := false
			for _, item := range privadas {
				if item.ID == p.ID {
					encontrada = item.FotosPendentes
				}
			}
			if !encontrada {
				t.Fatal("envio não pode ser recuperado na lista privada")
			}
			if _, _, err := conversas.NovoRepositorioPostgres(db).Abrir(ctx, outro, p.ID); !errors.Is(err, conversas.ErrPublicacaoNaoEncontrada) {
				t.Fatalf("conversa nova durante envio: %v", err)
			}
			_, err = db.Exec(ctx, `INSERT INTO public.doacao(publicacao_id,doador_id,donatario_id) VALUES($1::uuid,$2::uuid,$3::uuid)`, p.ID, dono, outro)
			var pgErro *pgconn.PgError
			if !errors.As(err, &pgErro) || pgErro.Code != "23514" {
				t.Fatalf("trigger permitiu doação sem API: %v", err)
			}
			// Conversa existente de uma sessão anterior: não depende da visibilidade pública.
			var chat string
			if err := db.QueryRow(ctx, `INSERT INTO public.conversa(publicacao_id) VALUES($1::uuid) RETURNING id::text`, p.ID).Scan(&chat); err != nil {
				t.Fatal(err)
			}
			if _, err := db.Exec(ctx, `INSERT INTO public.conversa_participante(conversa_id,usuario_id) VALUES($1::uuid,$2::uuid),($1::uuid,$3::uuid)`, chat, dono, outro); err != nil {
				t.Fatal(err)
			}
			pedido := inicio(chat, p, 1)
			if _, err := doacoes.Iniciar(ctx, outro, pedido); !errors.Is(err, ErrConflito) {
				t.Fatalf("doação durante envio: %v", err)
			}
			if _, err := fotos.FinalizarInicial(ctx, outro, p.ID); !errors.Is(err, publicacoes.ErrPublicacaoPropriaNaoEncontrada) {
				t.Fatalf("finalização alheia: %v", err)
			}
			recuperada, err := repo.BuscarPropria(ctx, dono, p.ID)
			if err != nil || !recuperada.FotosPendentes {
				t.Fatalf("retomada: %+v %v", recuperada, err)
			}
			// Upload real de metadados no PostgreSQL com Storage simulado e barreira.
			storage := &storageInicialTeste{entrou: make(chan struct{}), liberar: make(chan struct{})}
			servico := publicacoes.NovoServicoFotos(repo, storage)
			var dados bytes.Buffer
			if err := png.Encode(&dados, image.NewRGBA(image.Rect(0, 0, 2, 2))); err != nil {
				t.Fatal(err)
			}
			chave := novoID()
			ctxFoto := publicacoes.ContextoOperacaoFoto(ctx, chave, true)
			enviada := make(chan error, 1)
			go func() { _, err := servico.Adicionar(ctxFoto, dono, p.ID, dados.Bytes(), chave); enviada <- err }()
			<-storage.entrou
			doada := make(chan error, 1)
			go func() { _, err := doacoes.Iniciar(ctx, outro, pedido); doada <- err }()
			esperarBloqueioFoto(t, ctx, db, "%WHERE c.id=$1::uuid FOR UPDATE OF p%")
			close(storage.liberar)
			if err := <-enviada; err != nil {
				t.Fatal(err)
			}
			if err := <-doada; !errors.Is(err, ErrConflito) {
				t.Fatalf("doação concorrente com upload: %v", err)
			}

			// Trigger somente de teste: pausa a finalização já com a linha bloqueada.
			conn, err := db.Acquire(ctx)
			if err != nil {
				t.Fatal(err)
			}
			defer conn.Release()
			if _, err := conn.Exec(ctx, `SELECT pg_advisory_lock(hashtextextended($1,0))`, p.ID); err != nil {
				t.Fatal(err)
			}
			defer conn.Exec(ctx, `SELECT pg_advisory_unlock(hashtextextended($1,0))`, p.ID)
			if _, err := db.Exec(ctx, `CREATE OR REPLACE FUNCTION public.barreira_finalizacao_teste() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF OLD.fotos_pendentes AND NOT NEW.fotos_pendentes THEN PERFORM pg_advisory_xact_lock(hashtextextended(NEW.id::text,0)); END IF; RETURN NEW; END $$;
    CREATE TRIGGER barreira_finalizacao_teste BEFORE UPDATE ON public.publicacao FOR EACH ROW EXECUTE FUNCTION public.barreira_finalizacao_teste()`); err != nil {
				t.Fatal(err)
			}
			defer db.Exec(ctx, `DROP TRIGGER IF EXISTS barreira_finalizacao_teste ON public.publicacao; DROP FUNCTION IF EXISTS public.barreira_finalizacao_teste()`)
			finalizada := make(chan error, 1)
			go func() { _, err := fotos.FinalizarInicial(ctx, dono, p.ID); finalizada <- err }()
			esperarBloqueioFoto(t, ctx, db, "%UPDATE public.publicacao SET fotos_pendentes=FALSE%")
			go func() { _, err := doacoes.Iniciar(ctx, outro, pedido); doada <- err }()
			esperarBloqueioFoto(t, ctx, db, "%WHERE c.id=$1::uuid FOR UPDATE OF p%")
			if _, err := conn.Exec(ctx, `SELECT pg_advisory_unlock(hashtextextended($1,0))`, p.ID); err != nil {
				t.Fatal(err)
			}
			if err := <-finalizada; err != nil {
				t.Fatal(err)
			}
			if err := <-doada; err != nil {
				t.Fatalf("doação após finalização concorrente: %v", err)
			}
			if _, err := publico.Detalhar(ctx, p.ID, modalidade); err != nil {
				t.Fatalf("finalização não disponibilizou: %v", err)
			}
			if _, err := doacoes.Iniciar(ctx, outro, pedido); err != nil {
				t.Fatalf("retomada idempotente de doação: %v", err)
			}
			semFotos := criar(tipo, 10)
			if semFotos.FotosPendentes {
				t.Fatal("criação sem fotos mudou o comportamento")
			}
			if _, err := doacoes.Iniciar(ctx, outro, inicio(abrir(outro, semFotos.ID), semFotos, 1)); err != nil {
				t.Fatalf("doação sem fotos: %v", err)
			}
			for i := 0; i < 2; i++ {
				if f, err := fotos.FinalizarInicial(ctx, dono, p.ID); err != nil || f.FotosPendentes || len(f.Fotos) != 1 {
					t.Fatalf("finalização repetida: %+v %v", f, err)
				}
			}
			if _, err := fotos.Adicionar(ctx, dono, p.ID, dados.Bytes(), novoID()); !errors.Is(err, publicacoes.ErrPublicacaoComDoacoes) {
				t.Fatalf("edição após doação: %v", err)
			}
		})
	}
}
