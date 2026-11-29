package oportunidades

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/database"
)

// Executar apenas no PostgreSQL efêmero do workflow, nunca no Supabase remoto.
func TestIntegracaoConsultaPostgres(t *testing.T) {
	url := strings.TrimSpace(os.Getenv("BEMPROXIMO_TEST_DATABASE_URL"))
	if url == "" {
		t.Skip("BEMPROXIMO_TEST_DATABASE_URL ausente")
	}
	if os.Getenv("BEMPROXIMO_TEST_DB_CONFIRM") != "sim" {
		t.Fatal("teste requer confirmação explícita")
	}
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		t.Fatal(err)
	}
	if cfg.ConnConfig.Host != "localhost" && cfg.ConnConfig.Host != "127.0.0.1" && cfg.ConnConfig.Host != "::1" {
		t.Fatal("o teste só pode acessar o PostgreSQL local")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 40*time.Second)
	defer cancel()
	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	var nomeBanco string
	if err := pool.QueryRow(ctx, "SELECT current_database()").Scan(&nomeBanco); err != nil || nomeBanco != "bemproximo_ci" {
		t.Fatal("banco de testes inesperado")
	}

	const usuario = "550e8400-e29b-41d4-a716-44665544e951"
	const publicacao = "550e8400-e29b-41d4-a716-44665544e952"
	const endereco = "550e8400-e29b-41d4-a716-44665544e953"
	const categoria = "550e8400-e29b-41d4-a716-44665544e954"
	const item = "550e8400-e29b-41d4-a716-44665544e955"
	const categoriaSecundaria = "550e8400-e29b-41d4-a716-44665544e956"
	const itemSecundario = "550e8400-e29b-41d4-a716-44665544e957"
	const titulo = "Consulta CI Exclusiva Cobertores"
	const campanhaID = "550e8400-e29b-41d4-a716-44665544e958"

	// Limpa tanto na conclusão quanto em erros: cascatas removem publicações.
	defer func() {
		c, stop := context.WithTimeout(context.Background(), 10*time.Second)
		defer stop()
		_, _ = pool.Exec(c, "DELETE FROM auth.users WHERE id=$1::uuid", usuario)
		_, _ = pool.Exec(c, "DELETE FROM public.item WHERE id=$1::uuid", item)
		_, _ = pool.Exec(c, "DELETE FROM public.item WHERE id=$1::uuid", itemSecundario)
		_, _ = pool.Exec(c, "DELETE FROM public.categoria WHERE id=$1::uuid", categoria)
		_, _ = pool.Exec(c, "DELETE FROM public.categoria WHERE id=$1::uuid", categoriaSecundaria)
	}()
	executar := func(query string, valores ...any) {
		t.Helper()
		if _, err := pool.Exec(ctx, query, valores...); err != nil {
			t.Fatalf("preparar fixture de teste: %v", err)
		}
	}
	executar("INSERT INTO auth.users(id,email) VALUES ($1::uuid,$2)", usuario, "integracao-oportunidades@example.org")
	executar("INSERT INTO public.usuario(id,email,status) VALUES ($1::uuid,$2,'ATIVA')", usuario, "integracao-oportunidades@example.org")
	executar("INSERT INTO public.endereco(id,usuario_id,cep,logradouro,numero,bairro,cidade,estado) VALUES ($1::uuid,$2::uuid,$3,$4,$5,$6,$7,$8)",
		endereco, usuario, "30130009", "Rua Privada CI", "127", "Centro", "Belo Horizonte", "MG")
	executar("INSERT INTO public.publicacao(id,usuario_id,endereco_id,titulo,descricao) VALUES ($1::uuid,$2::uuid,$3::uuid,$4,$5)",
		publicacao, usuario, endereco, titulo, "Acolhimento para o inverno")
	executar("INSERT INTO public.necessidade(publicacao_id) VALUES ($1::uuid)", publicacao)
	executar("INSERT INTO public.publicacao(id,usuario_id,endereco_id,titulo,descricao) VALUES ($1::uuid,$2::uuid,$3::uuid,$4,$5)",
		campanhaID, usuario, endereco, "Campanha CI Teste", "Arrecadação local de materiais")
	var inicioCampanha, fimCampanha string
	if err := pool.QueryRow(ctx, "SELECT ((statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date-1)::text, (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date::text").Scan(&inicioCampanha, &fimCampanha); err != nil {
		t.Fatal(err)
	}
	executar("INSERT INTO public.campanha(publicacao_id,inicio,fim,forma_entrega) VALUES ($1::uuid,$2::date,$3::date,$4)",
		campanhaID, inicioCampanha, fimCampanha, "Retirada agendada")
	executar("INSERT INTO public.categoria(id,nome) VALUES ($1::uuid,$2)", categoria, "Vestuário")
	executar("INSERT INTO public.item(id,categoria_id,nome) VALUES ($1::uuid,$2::uuid,$3)", item, categoria, "Cobertor")
	executar("INSERT INTO public.item_publicacao(publicacao_id,item_id,quantidade,unidade,prioridade,condicao,tamanho) VALUES ($1::uuid,$2::uuid,3,'unidades','ALTA','USADO_BOM_ESTADO','Solteiro')", publicacao, item)

	repo := NovoRepositorio(pool)
	filtros := Filtros{Tipo: "pedido", Busca: titulo, Ordem: "recentes", Pagina: 1, Limite: 20}
	lista, err := repo.Listar(ctx, filtros)
	if err != nil {
		t.Fatalf("listar registros persistidos: %v", err)
	}
	if len(lista.Dados) != 1 || lista.Dados[0].ID != publicacao {
		t.Fatalf("esperada a publicação persistida, obtido %+v", lista)
	}
	dados := lista.Dados[0]
	if strings.Contains(dados.Local, "Rua Privada") || strings.Contains(dados.Local, "127") || !strings.Contains(dados.Local, "Belo Horizonte") {
		t.Fatalf("localidade pública expôs endereço privado ou ficou incompleta: %q", dados.Local)
	}
	if dados.Quantidade != 1 || len(dados.Itens) != 1 || dados.Itens[0].Nome != "Cobertor" {
		t.Fatalf("itens inconsistentes: %+v", dados)
	}
	const nomeCategoriaSecundaria = "Zeladoria CI Secundária"
	executar("INSERT INTO public.categoria(id,nome) VALUES ($1::uuid,$2)", categoriaSecundaria, nomeCategoriaSecundaria)
	executar("INSERT INTO public.item(id,categoria_id,nome) VALUES ($1::uuid,$2::uuid,$3)", itemSecundario, categoriaSecundaria, "Escova")
	executar("INSERT INTO public.item_publicacao(publicacao_id,item_id,quantidade,unidade,prioridade) VALUES ($1::uuid,$2::uuid,2,'litros','ALTA')", publicacao, itemSecundario)

	filtrosCategoria := filtros
	filtrosCategoria.Busca = nomeCategoriaSecundaria
	listaCategoria, err := repo.Listar(ctx, filtrosCategoria)
	if err != nil || len(listaCategoria.Dados) != 1 || listaCategoria.Dados[0].ID != publicacao || listaCategoria.Dados[0].Categoria != "Vestuário" {
		t.Fatalf("busca pela categoria secundária deve retornar a publicação e preservar sua categoria de exibição: %+v, %v", listaCategoria, err)
	}

	// Filtros reais combinados devem ser aplicados antes do LIMIT/OFFSET.
	combinar := Filtros{
		Tipo: "pedido", Categoria: nomeCategoriaSecundaria,
		Prioridade: "ALTA", Localizacao: "Belo Horizonte",
		Ordem: "prioridade", Pagina: 1, Limite: 1,
	}
	filtrada, err := repo.Listar(ctx, combinar)
	if err != nil || len(filtrada.Dados) != 1 || filtrada.Dados[0].ID != publicacao {
		t.Fatalf("filtros combinados incorretos: %+v, %v", filtrada, err)
	}
	combinar.Pagina = 2
	filtrada, err = repo.Listar(ctx, combinar)
	if err != nil || len(filtrada.Dados) != 0 {
		t.Fatalf("página além do conjunto filtrado deve estar vazia: %+v, %v", filtrada, err)
	}
	combinar.Pagina = 1
	combinar.Prioridade = "URGENTE"
	filtrada, err = repo.Listar(ctx, combinar)
	if err != nil || len(filtrada.Dados) != 0 {
		t.Fatalf("prioridade inexistente não deve retornar publicação: %+v, %v", filtrada, err)
	}
	combinar.Prioridade = "ALTA"
	combinar.Localizacao = "São Paulo"
	filtrada, err = repo.Listar(ctx, combinar)
	if err != nil || len(filtrada.Dados) != 0 {
		t.Fatalf("localização diferente não deve retornar publicação: %+v, %v", filtrada, err)
	}

	detalhe, err := repo.Detalhar(ctx, publicacao, "pedido")
	if err != nil || detalhe.ID != publicacao {
		t.Fatalf("detalhe persistido: %+v, %v", detalhe, err)
	}
	if detalhe.AutorPublico != "Pessoa participante" || detalhe.Campanha != nil {
		t.Fatalf("detalhe pedido deve preservar privacidade e não conter dados de campanha: %+v", detalhe)
	}
	var encontrouCondicao bool
	for _, registro := range detalhe.Itens {
		if registro.ID == item {
			encontrouCondicao = registro.Condicao != nil && *registro.Condicao == "USADO_BOM_ESTADO" && registro.Tamanho != nil && *registro.Tamanho == "Solteiro"
		}
	}
	if !encontrouCondicao {
		t.Fatal("a consulta pública deve preservar condição e tamanho persistidos")
	}
	campanha, err := repo.Detalhar(ctx, campanhaID, "campanha")
	if err != nil || campanha.ID != campanhaID || campanha.Campanha == nil {
		t.Fatalf("detalhe da campanha persistida indisponível: %+v, %v", campanha, err)
	}
	if campanha.Campanha.Inicio != inicioCampanha || campanha.Campanha.Fim != fimCampanha ||
		campanha.Campanha.FormaEntrega != "Retirada agendada" {
		t.Fatalf("campos de campanha inconsistentes: %+v", campanha.Campanha)
	}
	if _, err = repo.Detalhar(ctx, campanhaID, "pedido"); !errors.Is(err, ErrNaoEncontrada) {
		t.Fatalf("tipo incorreto da campanha deveria ser 404: %v", err)
	}
	// A rodada não pode expirar a campanha no próprio último dia.
	if _, err := database.ExpirarCampanhas(ctx, pool); err != nil {
		t.Fatal(err)
	}
	var situacaoHoje string
	if err := pool.QueryRow(ctx, "SELECT status::text FROM public.publicacao WHERE id=$1::uuid", campanhaID).Scan(&situacaoHoje); err != nil || situacaoHoje != "ATIVA" {
		t.Fatalf("último dia foi expirado: %s %v", situacaoHoje, err)
	}

	// O último dia continua público. Depois do prazo, a consulta bloqueia
	// mesmo antes da persistência periódica.
	executar("UPDATE public.campanha SET fim=inicio WHERE publicacao_id=$1::uuid", campanhaID)
	if _, err = repo.Detalhar(ctx, campanhaID, "campanha"); !errors.Is(err, ErrNaoEncontrada) {
		t.Fatalf("campanha vencida deveria retornar 404 antes da atualização: %v", err)
	}
	vencidas, err := repo.Listar(ctx, Filtros{Tipo: "campanha", Busca: "Campanha CI Teste", Pagina: 1, Limite: 20})
	if err != nil || len(vencidas.Dados) != 0 {
		t.Fatalf("campanha vencida apareceu na listagem: %+v %v", vencidas, err)
	}
	if _, err := database.ExpirarCampanhas(ctx, pool); err != nil {
		t.Fatal(err)
	}
	var status string
	var atualizado time.Time
	if err := pool.QueryRow(ctx, "SELECT status::text, atualizado_em FROM public.publicacao WHERE id=$1::uuid", campanhaID).Scan(&status, &atualizado); err != nil || status != "EXPIRADA" {
		t.Fatalf("expiração não persistida: %s %v", status, err)
	}
	if _, err := database.ExpirarCampanhas(ctx, pool); err != nil {
		t.Fatal(err)
	}
	var repetido time.Time
	if err := pool.QueryRow(ctx, "SELECT atualizado_em FROM public.publicacao WHERE id=$1::uuid", campanhaID).Scan(&repetido); err != nil || !repetido.Equal(atualizado) {
		t.Fatalf("repetição alterou campanha já expirada: %v", err)
	}
	executar("UPDATE public.publicacao SET status='CANCELADA' WHERE id=$1::uuid", campanhaID)
	if _, err := database.ExpirarCampanhas(ctx, pool); err != nil {
		t.Fatal(err)
	}
	if err := pool.QueryRow(ctx, "SELECT status::text FROM public.publicacao WHERE id=$1::uuid", campanhaID).Scan(&status); err != nil || status != "CANCELADA" {
		t.Fatalf("estado final alterado: %s %v", status, err)
	}
	if _, err = repo.Detalhar(ctx, campanhaID, "campanha"); !errors.Is(err, ErrNaoEncontrada) {
		t.Fatalf("campanha cancelada deveria retornar 404: %v", err)
	}
	// Matriz de estados: preserva datas futuras, estados finais e publicações
	// não relacionadas a campanhas; expira também uma campanha pausada.
	for _, caso := range []struct {
		nome, status, esperado string
		inicio, fim            int
	}{
		{"futura", "ATIVA", "ATIVA", 1, 2},
		{"vigente", "ATIVA", "ATIVA", -1, 1},
		{"pausada vencida", "PAUSADA", "EXPIRADA", -2, -1},
		{"concluída vencida", "CONCLUIDA", "CONCLUIDA", -2, -1},
		{"cancelada vencida", "CANCELADA", "CANCELADA", -2, -1},
	} {
		t.Run(caso.nome, func(t *testing.T) {
			var id, atual string
			if err := pool.QueryRow(ctx, `
				INSERT INTO public.publicacao(usuario_id,titulo,descricao,status)
				VALUES ($1::uuid,$2,'Teste de prazo',$3::public.status_publicacao) RETURNING id::text`,
				usuario, "Teste prazo "+caso.nome, caso.status).Scan(&id); err != nil {
				t.Fatal(err)
			}
			if _, err := pool.Exec(ctx, `
				INSERT INTO public.campanha(publicacao_id,inicio,fim,forma_entrega)
				VALUES ($1::uuid, (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date+$2::int, (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date+$3::int, 'Entrega local')`,
				id, caso.inicio, caso.fim); err != nil {
				t.Fatal(err)
			}
			defer func() { _, _ = pool.Exec(ctx, "DELETE FROM public.publicacao WHERE id=$1::uuid", id) }()
			if _, err := database.ExpirarCampanhas(ctx, pool); err != nil {
				t.Fatal(err)
			}
			if err := pool.QueryRow(ctx, "SELECT status::text FROM public.publicacao WHERE id=$1::uuid", id).Scan(&atual); err != nil || atual != caso.esperado {
				t.Fatalf("esperado %s, recebido %s: %v", caso.esperado, atual, err)
			}
		})
	}
	if err := pool.QueryRow(ctx, "SELECT status::text FROM public.publicacao WHERE id=$1::uuid", publicacao).Scan(&status); err != nil || status != "ATIVA" {
		t.Fatalf("necessidade foi alterada pela expiração de campanhas: %s %v", status, err)
	}
	if detalhe.Quantidade != 2 || listaCategoria.Dados[0].Quantidade != 2 {
		t.Fatalf("quantidade deve contar tipos de itens: lista=%+v detalhe=%+v", listaCategoria, detalhe)
	}
	if len(detalhe.Itens) != 2 || detalhe.Itens[0].Quantidade != 3 || detalhe.Itens[0].Unidade != "unidades" || detalhe.Itens[1].Quantidade != 2 || detalhe.Itens[1].Unidade != "litros" {
		t.Fatalf("quantidades físicas e unidades devem ser preservadas: %+v", detalhe.Itens)
	}

	// Linhas repetidas do mesmo item contam uma vez, mesmo com outra unidade.
	executar("INSERT INTO public.item_publicacao(publicacao_id,item_id,quantidade,unidade) VALUES ($1::uuid,$2::uuid,7,'caixas')", publicacao, item)
	// Itens distintos com o mesmo nome continuam sendo tipos distintos.
	executar("UPDATE public.item SET nome='Cobertor' WHERE id=$1::uuid", itemSecundario)
	repetidos, err := repo.Detalhar(ctx, publicacao, "pedido")
	if err != nil || repetidos.Quantidade != 2 || len(repetidos.Itens) != 3 {
		t.Fatalf("contagem distinta deve ignorar linhas repetidas sem agrupar por nome: %+v %v", repetidos, err)
	}
	ids := map[string]bool{}
	for _, registro := range repetidos.Itens {
		ids[registro.ID] = true
	}
	if len(ids) != 2 || !ids[item] || !ids[itemSecundario] {
		t.Fatalf("ids devem identificar o catálogo de itens: %+v", repetidos.Itens)
	}

	// Curingas na busca são literais, não devem ampliar os resultados.
	literal := filtros
	literal.Busca = titulo + "%_!"
	vazia, err := repo.Listar(ctx, literal)
	if err != nil || len(vazia.Dados) != 0 {
		t.Fatalf("busca literal indevida: %+v %v", vazia, err)
	}
	executar("UPDATE public.publicacao SET titulo=$2 WHERE id=$1::uuid", publicacao, literal.Busca)
	encontrada, err := repo.Listar(ctx, literal)
	if err != nil || len(encontrada.Dados) != 1 || encontrada.Dados[0].ID != publicacao {
		t.Fatalf("busca literal deve encontrar símbolos persistidos: %+v %v", encontrada, err)
	}
	executar("UPDATE public.publicacao SET titulo=$2 WHERE id=$1::uuid", publicacao, titulo)

	// Autor institucional deve expor somente nome fantasia, nunca dados privados.
	executar("INSERT INTO public.usuario_cnpj(usuario_id,cnpj,razao_social,nome_fantasia) VALUES ($1::uuid,'11444777000161','Razao Privada CI','Fantasia Publica CI')", usuario)
	executar("INSERT INTO public.instituicao(usuario_cnpj_id,tipo_instituicao,nome_responsavel) VALUES ($1::uuid,'ONG','Responsavel Privado CI')", usuario)
	institucional, err := repo.Detalhar(ctx, publicacao, "pedido")
	if err != nil || institucional.AutorPublico != "Fantasia Publica CI" || institucional.InstituicaoID == nil || *institucional.InstituicaoID != usuario {
		t.Fatalf("autor institucional incorreto: %+v %v", institucional, err)
	}
	resposta, err := json.Marshal(institucional)
	if err != nil {
		t.Fatal(err)
	}
	for _, privado := range []string{"11444777000161", "Razao Privada CI", "Responsavel Privado CI", "integracao-oportunidades@example.org", "Rua Privada CI", "30130009"} {
		if strings.Contains(string(resposta), privado) {
			t.Fatalf("resposta pública expôs %q", privado)
		}
	}

	// 21 registros exclusivos: verifica prioridades, desempate, páginas sem repetição e filtro antes do limite.
	const prefixo = "Paginacao CI Exclusiva"
	for indice := 0; indice < 21; indice++ {
		var id string
		if err := pool.QueryRow(ctx, "INSERT INTO public.publicacao(usuario_id,endereco_id,titulo,descricao,criado_em) VALUES ($1::uuid,$2::uuid,$3,'Teste de paginação','2026-11-01T12:00:00Z') RETURNING id::text", usuario, endereco, fmt.Sprintf("%s %02d", prefixo, indice)).Scan(&id); err != nil {
			t.Fatal(err)
		}
		executar("INSERT INTO public.necessidade(publicacao_id) VALUES ($1::uuid)", id)
		prioridade := "BAIXA"
		if indice < 11 {
			prioridade = "URGENTE"
		}
		executar("INSERT INTO public.item_publicacao(publicacao_id,item_id,quantidade,unidade,prioridade) VALUES ($1::uuid,$2::uuid,5,'kg',$3::public.prioridade)", id, item, prioridade)
	}
	paginacao := Filtros{Tipo: "pedido", Busca: prefixo, Ordem: "prioridade", Pagina: 1, Limite: 20}
	primeira, err := repo.Listar(ctx, paginacao)
	if err != nil || len(primeira.Dados) != 20 || primeira.ProximaPagina == nil || *primeira.ProximaPagina != 2 {
		t.Fatalf("primeira página: %+v %v", primeira, err)
	}
	vistos := map[string]bool{}
	for indice, registro := range primeira.Dados {
		if vistos[registro.ID] {
			t.Fatal("registro repetido na primeira página")
		}
		vistos[registro.ID] = true
		esperada := "BAIXA"
		if indice < 11 {
			esperada = "URGENTE"
		}
		if registro.Prioridade == nil || *registro.Prioridade != esperada {
			t.Fatalf("ordenação por prioridade: %+v", registro)
		}
	}
	paginacao.Pagina = 2
	segunda, err := repo.Listar(ctx, paginacao)
	if err != nil || len(segunda.Dados) != 1 || segunda.ProximaPagina != nil {
		t.Fatalf("segunda página: %+v %v", segunda, err)
	}
	if vistos[segunda.Dados[0].ID] {
		t.Fatal("registro repetido entre páginas")
	}
	paginacao.Pagina = 1
	paginacao.Prioridade = "URGENTE"
	urgentes, err := repo.Listar(ctx, paginacao)
	if err != nil || len(urgentes.Dados) != 11 || urgentes.ProximaPagina != nil {
		t.Fatalf("filtro antes da paginação: %+v %v", urgentes, err)
	}
	paginacao.Prioridade = ""
	paginacao.Ordem = "titulo"
	alfabetica, err := repo.Listar(ctx, paginacao)
	if err != nil || len(alfabetica.Dados) != 20 {
		t.Fatalf("ordenação alfabética: %+v %v", alfabetica, err)
	}
	for indice, registro := range alfabetica.Dados {
		if registro.Titulo != fmt.Sprintf("%s %02d", prefixo, indice) {
			t.Fatalf("ordem de títulos incorreta: %+v", registro)
		}
	}

	executar("UPDATE public.publicacao SET status='PAUSADA' WHERE id=$1::uuid", publicacao)
	lista, err = repo.Listar(ctx, filtros)
	if err != nil || len(lista.Dados) != 0 {
		t.Fatalf("publicação pausada não deve aparecer: %+v, %v", lista, err)
	}
	if _, err := repo.Detalhar(ctx, publicacao, "pedido"); !errors.Is(err, ErrNaoEncontrada) {
		t.Fatalf("detalhe inativo deveria ser 404: %v", err)
	}
}
