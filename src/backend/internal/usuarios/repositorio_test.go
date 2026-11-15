package usuarios

import (
	"context"
	"errors"
	"strings"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

const usuarioTeste = "550e8400-e29b-41d4-a716-446655440001"

var identidadeTeste = auth.Identity{UserID: usuarioTeste, Email: "ana@example.org"}

type chamadaSQL struct {
	sql  string
	args []any
}

type transacaoFake struct {
	pgx.Tx
	// travas guarda as chamadas a pg_advisory_xact_lock, separadas das
	// inserções para não mudar a contagem dos testes de INSERT.
	travas       []chamadaSQL
	erroTrava    error
	chamadas     []chamadaSQL
	falharNa     int
	erroInsercao error
	erroCommit   error
	confirmada   bool
	desfeita     bool
}

func (f *transacaoFake) Exec(_ context.Context, sql string, args ...any) (pgconn.CommandTag, error) {
	if strings.Contains(sql, "pg_advisory_xact_lock") {
		f.travas = append(f.travas, chamadaSQL{sql: sql, args: args})
		if f.erroTrava != nil {
			return pgconn.CommandTag{}, f.erroTrava
		}
		return pgconn.NewCommandTag("SELECT 1"), nil
	}
	f.chamadas = append(f.chamadas, chamadaSQL{sql: sql, args: args})
	if f.falharNa > 0 && len(f.chamadas) == f.falharNa {
		return pgconn.CommandTag{}, f.erroInsercao
	}
	return pgconn.NewCommandTag("INSERT 0 1"), nil
}

func (f *transacaoFake) Commit(context.Context) error {
	if f.erroCommit != nil {
		return f.erroCommit
	}
	f.confirmada = true
	return nil
}

func (f *transacaoFake) Rollback(context.Context) error {
	f.desfeita = true
	return nil
}

type poolFake struct {
	tx         *transacaoFake
	inicios    int
	erroInicio error
}

func (f *poolFake) Begin(context.Context) (pgx.Tx, error) {
	f.inicios++
	if f.erroInicio != nil {
		return nil, f.erroInicio
	}
	return f.tx, nil
}

func enderecoTeste() Endereco {
	return Endereco{
		CEP: "30130009", Logradouro: "Avenida Afonso Pena", Numero: "500",
		Bairro: "Centro", Cidade: "Belo Horizonte", Estado: "MG",
	}
}

func cadastroCPF() Cadastro {
	return Cadastro{
		TipoConta: ContaCPF,
		DadosCPF:  &DadosCPF{NomeCompleto: "Ana Costa", CPF: "52998224725"},
		Endereco:  enderecoTeste(),
	}
}

func cadastroONG() Cadastro {
	return Cadastro{
		TipoConta: ContaCNPJ,
		DadosCNPJ: &DadosCNPJ{
			RazaoSocial: "Empresa Exemplo", NomeFantasia: "Exemplo", CNPJ: "AB123456000110",
		},
		Instituicao: &Instituicao{TipoInstituicao: "ONG", NomeResponsavel: "Maria Silva"},
		Endereco:    enderecoTeste(),
	}
}

func TestCriarCPFTransacaoCompleta(t *testing.T) {
	tx := &transacaoFake{}
	pool := &poolFake{tx: tx}
	repo := &RepositorioPostgres{pool: pool}
	if err := repo.Criar(context.Background(), identidadeTeste, cadastroCPF()); err != nil {
		t.Fatal(err)
	}
	if pool.inicios != 1 || !tx.confirmada || len(tx.chamadas) != 3 {
		t.Fatalf("transacao incompleta: inicios=%d commit=%v inserts=%d", pool.inicios, tx.confirmada, len(tx.chamadas))
	}
	tabelas := []string{"public.usuario", "public.usuario_cpf", "public.endereco"}
	for i, tabela := range tabelas {
		if !strings.Contains(tx.chamadas[i].sql, "INSERT INTO "+tabela) {
			t.Errorf("insercao %d nao utiliza %s", i+1, tabela)
		}
		if tx.chamadas[i].args[0] != usuarioTeste {
			t.Errorf("UUID nao veio do Auth na insercao %d", i+1)
		}
		if strings.Contains(strings.ToLower(tx.chamadas[i].sql), "senha") {
			t.Fatal("SQL jamais deve incluir credenciais")
		}
	}
	if tx.chamadas[0].args[1] != identidadeTeste.Email {
		t.Fatal("email nao foi derivado da identidade Auth")
	}
}

func TestCriarCNPJInstitucionalAlfanumerico(t *testing.T) {
	tx := &transacaoFake{}
	repo := &RepositorioPostgres{pool: &poolFake{tx: tx}}
	if err := repo.Criar(context.Background(), identidadeTeste, cadastroONG()); err != nil {
		t.Fatal(err)
	}
	if !tx.confirmada || len(tx.chamadas) != 4 {
		t.Fatalf("esperadas quatro insercoes com COMMIT, obtidas %d", len(tx.chamadas))
	}
	esperadas := []string{"public.usuario", "public.usuario_cnpj", "public.instituicao", "public.endereco"}
	for i, tabela := range esperadas {
		if !strings.Contains(tx.chamadas[i].sql, "INSERT INTO "+tabela) {
			t.Errorf("insercao %d deveria gravar %s", i+1, tabela)
		}
	}
	if tx.chamadas[2].args[2] != "Maria Silva" {
		t.Fatal("nome do responsavel institucional nao foi persistido")
	}
}

func TestCriarCNPJGeralSemInstituicao(t *testing.T) {
	tx := &transacaoFake{}
	repo := &RepositorioPostgres{pool: &poolFake{tx: tx}}
	dados := cadastroONG()
	dados.Instituicao = nil
	if err := repo.Criar(context.Background(), identidadeTeste, dados); err != nil {
		t.Fatal(err)
	}
	if len(tx.chamadas) != 3 || !tx.confirmada {
		t.Fatal("CNPJ geral nao deveria inserir instituicao")
	}
}

func TestCriarRejeitaEntradaInvalidaAntesDaTransacao(t *testing.T) {
	casos := []struct {
		nome       string
		identidade auth.Identity
		dados      Cadastro
		erro       error
	}{
		{"uuid ausente", auth.Identity{Email: "ana@example.org"}, cadastroCPF(), ErrIdentidadeInvalida},
		{"email inválido", auth.Identity{UserID: usuarioTeste, Email: "nao-email"}, cadastroCPF(), ErrIdentidadeInvalida},
		{"sem especializacao", identidadeTeste, Cadastro{TipoConta: ContaCPF, Endereco: enderecoTeste()}, ErrCadastroInvalido},
		{"duas especializacoes", identidadeTeste, func() Cadastro { d := cadastroCPF(); d.DadosCNPJ = cadastroONG().DadosCNPJ; return d }(), ErrCadastroInvalido},
		{"instituicao em cpf", identidadeTeste, func() Cadastro { d := cadastroCPF(); d.Instituicao = cadastroONG().Instituicao; return d }(), ErrCadastroInvalido},
		{"cpf incorreto", identidadeTeste, func() Cadastro { d := cadastroCPF(); d.DadosCPF.CPF = "11111111111"; return d }(), ErrCadastroInvalido},
		{"cnpj incorreto", identidadeTeste, func() Cadastro { d := cadastroONG(); d.DadosCNPJ.CNPJ = "AB123456000111"; return d }(), ErrCadastroInvalido},
		{"nome responsavel invalido", identidadeTeste, func() Cadastro { d := cadastroONG(); d.Instituicao.NomeResponsavel = "Ana"; return d }(), ErrCadastroInvalido},
		{"endereco incompleto", identidadeTeste, func() Cadastro { d := cadastroCPF(); d.Endereco.CEP = ""; return d }(), ErrCadastroInvalido},
		{"uf invalida", identidadeTeste, func() Cadastro { d := cadastroCPF(); d.Endereco.Estado = "Minas"; return d }(), ErrCadastroInvalido},
	}
	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			pool := &poolFake{tx: &transacaoFake{}}
			repo := &RepositorioPostgres{pool: pool}
			err := repo.Criar(context.Background(), caso.identidade, caso.dados)
			if !errors.Is(err, caso.erro) || pool.inicios != 0 {
				t.Fatalf("esperado %v sem transacao; recebido %v e %d transacoes", caso.erro, err, pool.inicios)
			}
		})
	}
}

func TestCriarRollbackQuandoFalharQualquerInsercao(t *testing.T) {
	for posicao := 1; posicao <= 4; posicao++ {
		tx := &transacaoFake{falharNa: posicao, erroInsercao: errors.New("banco indisponivel")}
		repo := &RepositorioPostgres{pool: &poolFake{tx: tx}}
		err := repo.Criar(context.Background(), identidadeTeste, cadastroONG())
		if err == nil || tx.confirmada || !tx.desfeita {
			t.Fatalf("falha %d deveria desfazer a transacao: %v", posicao, err)
		}
		if len(tx.chamadas) != posicao {
			t.Fatalf("a escrita deveria parar na insercao %d", posicao)
		}
	}
}

func TestCriarConflitosDeUnicidade(t *testing.T) {
	testes := []struct {
		etapa, constraint string
		posicao           int
		esperado          error
	}{
		{"usuario", "usuario_pkey", 1, ErrPerfilJaExiste},
		{"email", "usuario_email_key", 1, ErrEmailJaExiste},
		{"cpf", "usuario_cpf_cpf_key", 2, ErrDocumentoJaExiste},
		{"cnpj", "usuario_cnpj_cnpj_key", 2, ErrDocumentoJaExiste},
	}
	for _, teste := range testes {
		t.Run(teste.etapa, func(t *testing.T) {
			tx := &transacaoFake{
				falharNa:     teste.posicao,
				erroInsercao: &pgconn.PgError{Code: "23505", ConstraintName: teste.constraint},
			}
			repo := &RepositorioPostgres{pool: &poolFake{tx: tx}}
			dados := cadastroCPF()
			if teste.etapa == "cnpj" {
				dados = cadastroONG()
			}
			err := repo.Criar(context.Background(), identidadeTeste, dados)
			if !errors.Is(err, teste.esperado) || tx.confirmada || !tx.desfeita {
				t.Fatalf("erro de unicidade %s nao foi mapeado: %v", teste.constraint, err)
			}
		})
	}
}

func TestCriarSemIdentidadePreviaNoAuth(t *testing.T) {
	tx := &transacaoFake{
		falharNa:     1,
		erroInsercao: &pgconn.PgError{Code: "23503", ConstraintName: "usuario_id_fkey"},
	}
	repo := &RepositorioPostgres{pool: &poolFake{tx: tx}}
	if err := repo.Criar(context.Background(), identidadeTeste, cadastroCPF()); !errors.Is(err, ErrIdentidadeSemAuth) {
		t.Fatalf("esperada falha de FK do Auth, recebido %v", err)
	}
}

func TestCriarNaoConfirmaErroDeCommit(t *testing.T) {
	tx := &transacaoFake{erroCommit: errors.New("commit falhou")}
	repo := &RepositorioPostgres{pool: &poolFake{tx: tx}}
	if err := repo.Criar(context.Background(), identidadeTeste, cadastroCPF()); err == nil || tx.confirmada || !tx.desfeita {
		t.Fatal("erro no commit nao deve ser considerado sucesso")
	}
}

func TestCriarNaoAbreTransacaoSemBanco(t *testing.T) {
	pool := &poolFake{erroInicio: errors.New("sem conexao")}
	repo := &RepositorioPostgres{pool: pool}
	if err := repo.Criar(context.Background(), identidadeTeste, cadastroCPF()); err == nil || pool.inicios != 1 {
		t.Fatal("falha ao iniciar transacao nao foi tratada")
	}
}

func TestCriarTravaCadastroAntesDeInserir(t *testing.T) {
	tx := &transacaoFake{}
	repo := &RepositorioPostgres{pool: &poolFake{tx: tx}}
	if err := repo.Criar(context.Background(), identidadeTeste, cadastroCPF()); err != nil {
		t.Fatal(err)
	}
	if len(tx.travas) != 1 || tx.travas[0].args[0] != usuarioTeste {
		t.Fatalf("Criar deveria travar o cadastro pelo UUID do Auth; travas=%v", tx.travas)
	}
}

func TestCriarNaoInsereSemTrava(t *testing.T) {
	tx := &transacaoFake{erroTrava: errors.New("trava falhou")}
	repo := &RepositorioPostgres{pool: &poolFake{tx: tx}}
	err := repo.Criar(context.Background(), identidadeTeste, cadastroCPF())
	if err == nil || len(tx.chamadas) != 0 || tx.confirmada || !tx.desfeita {
		t.Fatalf("sem trava nada deveria ser inserido: err=%v insercoes=%d", err, len(tx.chamadas))
	}
}

func TestComCadastroTravadoExecutaAcaoDentroDaTrava(t *testing.T) {
	tx := &transacaoFake{}
	repo := &RepositorioPostgres{pool: &poolFake{tx: tx}}
	travadoDuranteAcao := false
	err := repo.ComCadastroTravado(context.Background(), usuarioTeste, func(context.Context) error {
		travadoDuranteAcao = len(tx.travas) == 1 && !tx.confirmada
		return nil
	})
	if err != nil || !travadoDuranteAcao || !tx.confirmada {
		t.Fatalf("acao deveria rodar com a trava ativa e liberar no commit: err=%v", err)
	}
	if tx.travas[0].args[0] != usuarioTeste {
		t.Fatal("trava deveria usar o UUID do usuário")
	}
}

func TestComCadastroTravadoDesfazQuandoAcaoFalha(t *testing.T) {
	tx := &transacaoFake{}
	repo := &RepositorioPostgres{pool: &poolFake{tx: tx}}
	esperado := errors.New("falha na acao")
	err := repo.ComCadastroTravado(context.Background(), usuarioTeste, func(context.Context) error {
		return esperado
	})
	if !errors.Is(err, esperado) || tx.confirmada || !tx.desfeita {
		t.Fatalf("falha na acao deveria liberar a trava sem commit: %v", err)
	}
}

func TestComCadastroTravadoNaoExecutaAcaoSemTrava(t *testing.T) {
	tx := &transacaoFake{erroTrava: errors.New("trava falhou")}
	repo := &RepositorioPostgres{pool: &poolFake{tx: tx}}
	executou := false
	err := repo.ComCadastroTravado(context.Background(), usuarioTeste, func(context.Context) error {
		executou = true
		return nil
	})
	if err == nil || executou {
		t.Fatal("sem trava a acao nao pode rodar")
	}
}
