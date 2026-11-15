package usuarios

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

// IniciadorTransacao permite usar o pool real ou um substituto em testes.
type iniciadorTransacao interface {
	Begin(ctx context.Context) (pgx.Tx, error)
}

// sqlTravarCadastro trava o cadastro de um usuário até o fim da transação.
// O POST de perfil (Criar) e o descarte da identidade pendente (#214) usam a
// mesma trava, então um sempre espera o outro terminar.
const sqlTravarCadastro = `SELECT pg_advisory_xact_lock(hashtextextended($1::text, 0))`

type RepositorioPostgres struct {
	pool iniciadorTransacao
}

func NovoRepositorioPostgres(pool *pgxpool.Pool) *RepositorioPostgres {
	if pool == nil {
		panic("pool PostgreSQL é obrigatório")
	}
	return &RepositorioPostgres{pool: pool}
}

// Criar persiste usuario, uma unica especializacao, instituicao (quando
// aplicavel) e endereco inicial completo em uma unica transacao.
// Nao cria identidade no Auth, nao modifica senha e nao registra rotas HTTP.
func (r *RepositorioPostgres) Criar(
	ctx context.Context,
	identidade auth.Identity,
	cadastro Cadastro,
) error {
	if err := validarCadastro(identidade, cadastro); err != nil {
		return err
	}

	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("iniciar transação do cadastro: %w", err)
	}
	// Usa um contexto independente para liberar a transacao, mesmo que a
	// requisicao tenha sido cancelada. Apos Commit, Rollback e inofensivo.
	defer func() {
		rollbackCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = tx.Rollback(rollbackCtx)
	}()

	// Espera um descarte da mesma identidade terminar antes de inserir (#214).
	// Se a identidade tiver sido apagada, a FK de usuario falha e vira
	// ErrIdentidadeSemAuth.
	if _, err := tx.Exec(ctx, sqlTravarCadastro, identidade.UserID); err != nil {
		return fmt.Errorf("travar cadastro: %w", err)
	}

	var telefone any
	if cadastro.Telefone != nil {
		telefone = *cadastro.Telefone
	}
	if err := executarInsercao(ctx, tx, "usuario", `
		INSERT INTO public.usuario (id, email, telefone)
		VALUES ($1::uuid, $2, $3)
	`, identidade.UserID, identidade.Email, telefone); err != nil {
		return err
	}

	switch cadastro.TipoConta {
	case ContaCPF:
		if err := executarInsercao(ctx, tx, "usuario_cpf", `
			INSERT INTO public.usuario_cpf (usuario_id, nome_completo, cpf)
			VALUES ($1::uuid, $2, $3)
		`, identidade.UserID,
			cadastro.DadosCPF.NomeCompleto, cadastro.DadosCPF.CPF); err != nil {
			return err
		}
	case ContaCNPJ:
		if err := executarInsercao(ctx, tx, "usuario_cnpj", `
			INSERT INTO public.usuario_cnpj
				(usuario_id, razao_social, nome_fantasia, cnpj)
			VALUES ($1::uuid, $2, $3, $4)
		`, identidade.UserID, cadastro.DadosCNPJ.RazaoSocial,
			cadastro.DadosCNPJ.NomeFantasia, cadastro.DadosCNPJ.CNPJ); err != nil {
			return err
		}

		if cadastro.Instituicao != nil {
			if err := executarInsercao(ctx, tx, "instituicao", `
				INSERT INTO public.instituicao
					(usuario_cnpj_id, tipo_instituicao, nome_responsavel)
				VALUES ($1::uuid, $2::public.tipo_instituicao, $3)
			`, identidade.UserID, cadastro.Instituicao.TipoInstituicao,
				cadastro.Instituicao.NomeResponsavel); err != nil {
				return err
			}
		}
	}

	e := cadastro.Endereco
	var complemento any
	if e.Complemento != nil {
		complemento = *e.Complemento
	}
	// O endereço do cadastro é o primeiro do usuário, então já nasce principal (#227).
	if err := executarInsercao(ctx, tx, "endereco", `
		INSERT INTO public.endereco
			(usuario_id, cep, logradouro, numero, complemento, bairro, cidade, estado, principal)
		VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8, TRUE)
	`, identidade.UserID, e.CEP, e.Logradouro, e.Numero,
		complemento, e.Bairro, e.Cidade, e.Estado); err != nil {
		return err
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("confirmar transação do cadastro: %w", err)
	}
	return nil
}

// ComCadastroTravado executa acao com o cadastro do usuário travado, usando a
// mesma trava de Criar. Enquanto acao roda, nenhum perfil novo dessa identidade
// pode ser gravado; um POST concluído antes já está visível para acao.
func (r *RepositorioPostgres) ComCadastroTravado(
	ctx context.Context,
	usuarioID string,
	acao func(context.Context) error,
) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("iniciar transação da trava de cadastro: %w", err)
	}
	defer func() {
		rollbackCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = tx.Rollback(rollbackCtx)
	}()

	if _, err := tx.Exec(ctx, sqlTravarCadastro, usuarioID); err != nil {
		return fmt.Errorf("travar cadastro: %w", err)
	}
	if err := acao(ctx); err != nil {
		return err
	}
	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("liberar trava de cadastro: %w", err)
	}
	return nil
}

func executarInsercao(
	ctx context.Context,
	tx pgx.Tx,
	tabela string,
	consulta string,
	argumentos ...any,
) error {
	tag, err := tx.Exec(ctx, consulta, argumentos...)
	if err != nil {
		return fmt.Errorf("inserir %s: %w", tabela, classificarErroBanco(err))
	}
	if tag.RowsAffected() != 1 {
		return fmt.Errorf("inserir %s: quantidade inesperada de linhas afetadas", tabela)
	}
	return nil
}

func classificarErroBanco(err error) error {
	var pgErr *pgconn.PgError
	if !errors.As(err, &pgErr) {
		return err
	}
	switch pgErr.Code {
	case "23505":
		switch pgErr.ConstraintName {
		case "usuario_pkey", "usuario_cpf_pkey", "usuario_cnpj_pkey", "instituicao_pkey":
			return fmt.Errorf("%w: %w", ErrPerfilJaExiste, err)
		case "usuario_email_key":
			return fmt.Errorf("%w: %w", ErrEmailJaExiste, err)
		case "usuario_cpf_cpf_key", "usuario_cnpj_cnpj_key":
			return fmt.Errorf("%w: %w", ErrDocumentoJaExiste, err)
		default:
			return fmt.Errorf("%w: %w", ErrConflitoPersistencia, err)
		}
	case "23503":
		// usuario.id referencia auth.users.id; a identidade Auth ja deve existir.
		if pgErr.ConstraintName == "usuario_id_fkey" {
			return fmt.Errorf("%w: %w", ErrIdentidadeSemAuth, err)
		}
	case "23502", "23514", "22001", "22P02":
		return fmt.Errorf("%w: %w", ErrCadastroInvalido, err)
	}
	return err
}

var _ Repositorio = (*RepositorioPostgres)(nil)
