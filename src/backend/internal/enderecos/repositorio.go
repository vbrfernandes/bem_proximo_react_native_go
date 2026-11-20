package enderecos

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type banco interface {
	Begin(ctx context.Context) (pgx.Tx, error)
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
}

// RepositorioPostgres grava e consulta a tabela public.endereco. Todas as
// consultas filtram por usuario_id, então um endereço de outra pessoa nunca é
// lido nem alterado.
type RepositorioPostgres struct {
	db banco
}

func NovoRepositorioPostgres(pool *pgxpool.Pool) *RepositorioPostgres {
	if pool == nil {
		panic("pool PostgreSQL é obrigatório")
	}
	return &RepositorioPostgres{db: pool}
}

const colunasEndereco = `
	id::text, cep, logradouro, numero, complemento,
	bairro, cidade, estado, principal`

// Principal primeiro; os demais pela ordem de criação. (cep IS NULL) e id
// mantêm a ordem estável para endereços antigos com a mesma data.
const ordemEnderecos = `principal DESC, (cep IS NULL) ASC, criado_em ASC, id ASC`

type linha interface {
	Scan(dest ...any) error
}

func lerEndereco(l linha) (Endereco, error) {
	var e Endereco
	var cep, logradouro, numero, complemento sql.NullString
	err := l.Scan(
		&e.ID, &cep, &logradouro, &numero, &complemento,
		&e.Bairro, &e.Cidade, &e.Estado, &e.Principal,
	)
	if err != nil {
		return Endereco{}, err
	}
	// Endereços antigos podem ter só bairro, cidade e estado.
	e.CEP = cep.String
	e.Logradouro = logradouro.String
	e.Numero = numero.String
	if complemento.Valid {
		valor := complemento.String
		e.Complemento = &valor
	}
	return e, nil
}

// verificarConta confirma que o perfil existe e está ATIVO. Com
// travar, a linha do usuário fica bloqueada até o fim da transação: duas
// escritas de endereço do mesmo usuário nunca rodam ao mesmo tempo (limite e
// troca de principal ficam consistentes).
func verificarConta(ctx context.Context, db interface {
	QueryRow(context.Context, string, ...any) pgx.Row
}, usuarioID string, travar bool) error {
	consulta := `SELECT status::text FROM public.usuario WHERE id = $1::uuid`
	if travar {
		consulta += ` FOR NO KEY UPDATE`
	}

	var status string
	err := db.QueryRow(ctx, consulta, usuarioID).Scan(&status)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrPerfilNaoEncontrado
	}
	if err != nil {
		return fmt.Errorf("verificar conta: %w", err)
	}
	// Só conta ATIVA opera endereços: EXCLUSAO_SOLICITADA e EXCLUIDA não.
	if status != "ATIVA" {
		return ErrContaExcluida
	}
	return nil
}

func (r *RepositorioPostgres) Listar(ctx context.Context, usuarioID string) ([]Endereco, error) {
	if err := verificarConta(ctx, r.db, usuarioID, false); err != nil {
		return nil, err
	}

	rows, err := r.db.Query(ctx, `
		SELECT `+colunasEndereco+`
		FROM public.endereco
		WHERE usuario_id = $1::uuid
		ORDER BY `+ordemEnderecos, usuarioID)
	if err != nil {
		return nil, fmt.Errorf("listar endereços: %w", err)
	}
	defer rows.Close()

	lista := make([]Endereco, 0)
	for rows.Next() {
		e, err := lerEndereco(rows)
		if err != nil {
			return nil, fmt.Errorf("ler endereço: %w", err)
		}
		lista = append(lista, e)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("percorrer endereços: %w", err)
	}
	return lista, nil
}

// emTransacao abre uma transação com a conta travada e confirma se acao
// terminar sem erro.
func (r *RepositorioPostgres) emTransacao(
	ctx context.Context,
	usuarioID string,
	acao func(tx pgx.Tx) (Endereco, error),
) (Endereco, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return Endereco{}, fmt.Errorf("iniciar transação: %w", err)
	}
	defer func() {
		rollbackCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = tx.Rollback(rollbackCtx)
	}()

	if err := verificarConta(ctx, tx, usuarioID, true); err != nil {
		return Endereco{}, err
	}

	endereco, err := acao(tx)
	if err != nil {
		return Endereco{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Endereco{}, fmt.Errorf("confirmar transação: %w", err)
	}
	return endereco, nil
}

func (r *RepositorioPostgres) Criar(ctx context.Context, usuarioID string, dados Dados) (Endereco, error) {
	return r.emTransacao(ctx, usuarioID, func(tx pgx.Tx) (Endereco, error) {
		var quantidade int
		var temPrincipal bool
		err := tx.QueryRow(ctx, `
			SELECT COUNT(*), COALESCE(BOOL_OR(principal), FALSE)
			FROM public.endereco
			WHERE usuario_id = $1::uuid
		`, usuarioID).Scan(&quantidade, &temPrincipal)
		if err != nil {
			return Endereco{}, fmt.Errorf("contar endereços: %w", err)
		}
		if quantidade >= LimiteEnderecosPorUsuario {
			return Endereco{}, ErrLimiteEnderecos
		}

		// O endereço novo só vira principal se o usuário ainda não tiver um.
		endereco, err := lerEndereco(tx.QueryRow(ctx, `
			INSERT INTO public.endereco
				(usuario_id, cep, logradouro, numero, complemento,
				 bairro, cidade, estado, principal)
			VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8, $9)
			RETURNING `+colunasEndereco,
			usuarioID, dados.CEP, dados.Logradouro, dados.Numero,
			textoOuNull(dados.Complemento), dados.Bairro, dados.Cidade,
			dados.Estado, !temPrincipal,
		))
		if err != nil {
			return Endereco{}, fmt.Errorf("inserir endereço: %w", classificarErroBanco(err))
		}
		return endereco, nil
	})
}

// buscarParaAlterar trava o endereço, somente se ele for do usuário.
func buscarParaAlterar(ctx context.Context, tx pgx.Tx, usuarioID, enderecoID string) (Endereco, error) {
	endereco, err := lerEndereco(tx.QueryRow(ctx, `
		SELECT `+colunasEndereco+`
		FROM public.endereco
		WHERE id = $2::uuid AND usuario_id = $1::uuid
		FOR UPDATE
	`, usuarioID, enderecoID))
	if errors.Is(err, pgx.ErrNoRows) {
		return Endereco{}, ErrEnderecoNaoEncontrado
	}
	if err != nil {
		return Endereco{}, fmt.Errorf("buscar endereço: %w", err)
	}
	return endereco, nil
}

func (r *RepositorioPostgres) Atualizar(
	ctx context.Context,
	usuarioID, enderecoID string,
	aplicar func(atual Dados) (Dados, error),
) (Endereco, error) {
	return r.emTransacao(ctx, usuarioID, func(tx pgx.Tx) (Endereco, error) {
		atual, err := buscarParaAlterar(ctx, tx, usuarioID, enderecoID)
		if err != nil {
			return Endereco{}, err
		}

		novo, err := aplicar(atual.Dados())
		if err != nil {
			return Endereco{}, err
		}

		// Coordenadas antigas deixam de valer se o local mudou.
		mudouLocal := novo.CEP != atual.CEP || novo.Logradouro != atual.Logradouro ||
			novo.Numero != atual.Numero || novo.Bairro != atual.Bairro ||
			novo.Cidade != atual.Cidade || novo.Estado != atual.Estado

		endereco, err := lerEndereco(tx.QueryRow(ctx, `
			UPDATE public.endereco
			SET cep = $3, logradouro = $4, numero = $5, complemento = $6,
				bairro = $7, cidade = $8, estado = $9,
				latitude = CASE WHEN $10 THEN NULL ELSE latitude END,
				longitude = CASE WHEN $10 THEN NULL ELSE longitude END
			WHERE id = $2::uuid AND usuario_id = $1::uuid
			RETURNING `+colunasEndereco,
			usuarioID, enderecoID, novo.CEP, novo.Logradouro, novo.Numero,
			textoOuNull(novo.Complemento), novo.Bairro, novo.Cidade, novo.Estado,
			mudouLocal,
		))
		if err != nil {
			return Endereco{}, fmt.Errorf("atualizar endereço: %w", classificarErroBanco(err))
		}
		return endereco, nil
	})
}

func (r *RepositorioPostgres) DefinirPrincipal(
	ctx context.Context,
	usuarioID, enderecoID string,
) (Endereco, error) {
	return r.emTransacao(ctx, usuarioID, func(tx pgx.Tx) (Endereco, error) {
		escolhido, err := buscarParaAlterar(ctx, tx, usuarioID, enderecoID)
		if err != nil {
			return Endereco{}, err
		}
		if escolhido.Principal {
			return escolhido, nil
		}

		// Em dois passos: o índice único parcial não aceita dois principais
		// nem por um instante.
		if _, err := tx.Exec(ctx, `
			UPDATE public.endereco
			SET principal = FALSE
			WHERE usuario_id = $1::uuid AND principal AND id <> $2::uuid
		`, usuarioID, enderecoID); err != nil {
			return Endereco{}, fmt.Errorf("desmarcar principal: %w", err)
		}

		endereco, err := lerEndereco(tx.QueryRow(ctx, `
			UPDATE public.endereco
			SET principal = TRUE
			WHERE id = $2::uuid AND usuario_id = $1::uuid
			RETURNING `+colunasEndereco, usuarioID, enderecoID))
		if err != nil {
			return Endereco{}, fmt.Errorf("marcar principal: %w", err)
		}
		return endereco, nil
	})
}

func (r *RepositorioPostgres) PertenceAoUsuario(
	ctx context.Context,
	usuarioID, enderecoID string,
) (bool, error) {
	var pertence bool
	err := r.db.QueryRow(ctx, `
		SELECT EXISTS (
			SELECT 1 FROM public.endereco
			WHERE id = $2::uuid AND usuario_id = $1::uuid
		)
	`, usuarioID, enderecoID).Scan(&pertence)
	if err != nil {
		return false, fmt.Errorf("verificar dono do endereço: %w", err)
	}
	return pertence, nil
}

func textoOuNull(valor *string) any {
	if valor == nil {
		return nil
	}
	return *valor
}

// classificarErroBanco transforma violações de CHECK, NOT NULL e tamanho em
// dado inválido (a validação do serviço deveria ter barrado antes).
func classificarErroBanco(err error) error {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) {
		switch pgErr.Code {
		case "23502", "23514", "22001":
			return fmt.Errorf("%w: %w", ErrDadosInvalidos, err)
		}
	}
	return err
}

var _ Repositorio = (*RepositorioPostgres)(nil)
