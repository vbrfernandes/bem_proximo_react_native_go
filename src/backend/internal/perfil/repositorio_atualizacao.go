package perfil

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
)

// AtualizarPerfil altera somente os campos previamente
// validados, dentro de uma transação PostgreSQL.
func (r *RepositorioPostgres) AtualizarPerfil(
	ctx context.Context,
	usuarioID string,
	dados AtualizacaoValidada,
) (Perfil, error) {

	tx, err := r.pool.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return Perfil{}, fmt.Errorf("iniciar transação: %w", err)
	}
	defer tx.Rollback(ctx)

	// Trava o registro e verifica novamente o tipo da conta.
	// A validação do serviço pode ter ocorrido antes
	// de alguma alteração concorrente.
	const consultarConta = `
		SELECT
			u.status::text,
			EXISTS (
				SELECT 1 FROM public.usuario_cpf
				WHERE usuario_id = u.id
			),
			EXISTS (
				SELECT 1 FROM public.usuario_cnpj
				WHERE usuario_id = u.id
			),
			EXISTS (
				SELECT 1 FROM public.instituicao
				WHERE usuario_cnpj_id = u.id
			)
		FROM public.usuario AS u
		WHERE u.id = $1::uuid
		FOR UPDATE OF u
	`

	var status string
	var temCPF, temCNPJ, temInstituicao bool

	err = tx.QueryRow(ctx, consultarConta, usuarioID).Scan(
		&status,
		&temCPF,
		&temCNPJ,
		&temInstituicao,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return Perfil{}, ErrPerfilNaoEncontrado
	}
	if err != nil {
		return Perfil{}, fmt.Errorf("verificar conta: %w", err)
	}


	// Apenas contas ativas podem atualizar seus dados.
	// Bloqueia contas com exclusao solicitada ou concluida.
	if StatusConta(status) != StatusAtiva {
		return Perfil{}, ErrContaExcluida
	}

	// Revalida a especialização antes de escrever.
	camposInvalidos := make(map[string]string)

	if dados.NomeCompleto != nil && !temCPF {
		camposInvalidos["nome_completo"] =
			"Campo incompatível com o tipo de conta."
	}

	if dados.RazaoSocial != nil && !temCNPJ {
		camposInvalidos["razao_social"] =
			"Campo incompatível com o tipo de conta."
	}

	if dados.NomeFantasia != nil && !temCNPJ {
		camposInvalidos["nome_fantasia"] =
			"Campo incompatível com o tipo de conta."
	}

	if dados.Instituicao != nil && !temInstituicao {
		camposInvalidos["instituicao"] =
			"Instituição não cadastrada para esta conta."
	}

	if temCPF == temCNPJ ||
		(temInstituicao && !temCNPJ) {
		return Perfil{}, errors.New(
			"especialização de conta inconsistente",
		)
	}

	if len(camposInvalidos) > 0 {
		return Perfil{}, &ErroValidacao{
			Campos: camposInvalidos,
		}
	}

	// Executa uma atualização e confirma que afetou
	// exatamente um registro.
	executar := func(consulta string, argumentos ...any) error {
		comando, err := tx.Exec(
			ctx, consulta, argumentos...,
		)
		if err != nil {
			return fmt.Errorf("executar atualização: %w", err)
		}

		if comando.RowsAffected() != 1 {
			return errors.New(
				"registro esperado não encontrado na atualização",
			)
		}

		return nil
	}

	// Atualização de pessoa física.
	if dados.NomeCompleto != nil {
		err = executar(`
			UPDATE public.usuario_cpf
			SET nome_completo = $2
			WHERE usuario_id = $1::uuid
		`, usuarioID, *dados.NomeCompleto)

		if err != nil {
			return Perfil{}, err
		}
	}

	// Atualização de pessoa jurídica.
	if dados.RazaoSocial != nil {
		err = executar(`
			UPDATE public.usuario_cnpj
			SET razao_social = $2
			WHERE usuario_id = $1::uuid
		`, usuarioID, *dados.RazaoSocial)

		if err != nil {
			return Perfil{}, err
		}
	}

	if dados.NomeFantasia != nil {
		err = executar(`
			UPDATE public.usuario_cnpj
			SET nome_fantasia = $2
			WHERE usuario_id = $1::uuid
		`, usuarioID, *dados.NomeFantasia)

		if err != nil {
			return Perfil{}, err
		}
	}

	// Atualização de instituição já existente.
	if dados.Instituicao != nil {
		err = executar(`
			UPDATE public.instituicao
			SET
				tipo_instituicao = $2::public.tipo_instituicao,
				nome_responsavel = $3
			WHERE usuario_cnpj_id = $1::uuid
		`,
			usuarioID,
			string(dados.Instituicao.TipoInstituicao),
			dados.Instituicao.NomeResponsavel,
		)

		if err != nil {
			return Perfil{}, err
		}
	}

	// Atualiza a tabela principal.
	// O trigger existente mantém atualizado_em.
	if dados.TelefoneInformado {
		var telefone any

		if dados.Telefone != nil {
			telefone = *dados.Telefone
		}

		err = executar(`
			UPDATE public.usuario
			SET telefone = $2
			WHERE id = $1::uuid
		`, usuarioID, telefone)
	} else {
		err = executar(`
			UPDATE public.usuario
			SET atualizado_em = NOW()
			WHERE id = $1::uuid
		`, usuarioID)
	}

	if err != nil {
		return Perfil{}, err
	}

	// Consulta o perfil atualizado dentro da transação.
	// O SELECT já enxerga as alterações realizadas por ela.
	atualizado, err := consultarPerfil(ctx, tx, usuarioID)
	if err != nil {
		return Perfil{}, fmt.Errorf(
			"consultar perfil atualizado na transação: %w",
			err,
		)
	}

	// Somente confirma a gravação quando a leitura
	// do perfil completo também foi bem-sucedida.
	if err := tx.Commit(ctx); err != nil {
		return Perfil{}, fmt.Errorf(
			"confirmar transação: %w",
			err,
		)
	}

	return atualizado, nil
}

// Verificação em tempo de compilação:
// o repositório PostgreSQL implementa a interface
// exigida pelo serviço.
var _ Repositorio = (*RepositorioPostgres)(nil)
