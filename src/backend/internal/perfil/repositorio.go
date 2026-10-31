package perfil

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// RepositorioPostgres consulta perfis no banco da aplicação.
type RepositorioPostgres struct {
	pool *pgxpool.Pool
}

type consultadorSQL interface {
	QueryRow(
		ctx context.Context,
		sql string,
		args ...any,
	) pgx.Row

	Query(
		ctx context.Context,
		sql string,
		args ...any,
	) (pgx.Rows, error)
}

func NewRepositorioPostgres(pool *pgxpool.Pool) *RepositorioPostgres {
	if pool == nil {
		panic("pool PostgreSQL é obrigatório")
	}
	return &RepositorioPostgres{pool: pool}
}

// ConsultarPerfil procura somente o usuário identificado
// pelo UUID obtido após autenticação no Supabase Auth.

func (r *RepositorioPostgres) ConsultarPerfil(
	ctx context.Context,
	usuarioID string,
) (Perfil, error) {
	return consultarPerfil(ctx, r.pool, usuarioID)
}

func consultarPerfil(
	ctx context.Context,
	db consultadorSQL,
	usuarioID string,
) (Perfil, error) {
	const consulta = `
		SELECT
			u.id::text,
			u.email,
			u.telefone,
			u.status::text,
			u.criado_em,
			u.atualizado_em,
			u.excluido_em,
			cpf.usuario_id IS NOT NULL,
			cpf.nome_completo,
			cpf.cpf,
			cnpj.usuario_id IS NOT NULL,
			cnpj.razao_social,
			cnpj.nome_fantasia,
			cnpj.cnpj,
			i.usuario_cnpj_id IS NOT NULL,
			i.tipo_instituicao::text,
			i.nome_responsavel
		FROM public.usuario AS u
		LEFT JOIN public.usuario_cpf AS cpf
			ON cpf.usuario_id = u.id
		LEFT JOIN public.usuario_cnpj AS cnpj
			ON cnpj.usuario_id = u.id
		LEFT JOIN public.instituicao AS i
			ON i.usuario_cnpj_id = cnpj.usuario_id
		WHERE u.id = $1::uuid
	`

	var resultado Perfil
	var telefone, nomeCPF, documentoCPF sql.NullString
	var razaoSocial, nomeFantasia, documentoCNPJ sql.NullString
	var tipoInstituicao, nomeResponsavel sql.NullString
	var excluidoEm sql.NullTime
	var status string
	var temCPF, temCNPJ, temInstituicao bool

	err := db.QueryRow(ctx, consulta, usuarioID).Scan(
		&resultado.ID,
		&resultado.Email,
		&telefone,
		&status,
		&resultado.CriadoEm,
		&resultado.AtualizadoEm,
		&excluidoEm,
		&temCPF,
		&nomeCPF,
		&documentoCPF,
		&temCNPJ,
		&razaoSocial,
		&nomeFantasia,
		&documentoCNPJ,
		&temInstituicao,
		&tipoInstituicao,
		&nomeResponsavel,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return Perfil{}, ErrPerfilNaoEncontrado
	}
	if err != nil {
		return Perfil{}, fmt.Errorf("consultar perfil: %w", err)
	}

	resultado.Status = StatusConta(status)

	if resultado.Status == StatusExcluida {
		return Perfil{}, ErrContaExcluida
	}

	if telefone.Valid {
		resultado.Telefone = &telefone.String
	}
	if excluidoEm.Valid {
		resultado.ExcluidoEm = &excluidoEm.Time
	}

	// Uma conta deve possuir exatamente uma especialização.
	if temCPF == temCNPJ || (temInstituicao && !temCNPJ) {
		return Perfil{}, errors.New("especialização de perfil inconsistente")
	}

	if temCPF {
		if !nomeCPF.Valid || !documentoCPF.Valid {
			return Perfil{}, errors.New("dados CPF incompletos")
		}
		resultado.TipoConta = ContaCPF
		resultado.DadosCPF = &DadosCPF{
			NomeCompleto: nomeCPF.String,
			CPF:          documentoCPF.String,
		}
	}

	if temCNPJ {
		if !razaoSocial.Valid || !nomeFantasia.Valid || !documentoCNPJ.Valid {
			return Perfil{}, errors.New("dados CNPJ incompletos")
		}
		resultado.TipoConta = ContaCNPJ
		resultado.DadosCNPJ = &DadosCNPJ{
			RazaoSocial:  razaoSocial.String,
			NomeFantasia: nomeFantasia.String,
			CNPJ:         documentoCNPJ.String,
		}
	}

	if temInstituicao {
		if !tipoInstituicao.Valid || !nomeResponsavel.Valid {
			return Perfil{}, errors.New("dados institucionais incompletos")
		}
		resultado.Instituicao = &Instituicao{
			TipoInstituicao: TipoInstituicao(tipoInstituicao.String),
			NomeResponsavel: nomeResponsavel.String,
		}
	}

	endereco, err := consultarEndereco(ctx, db, usuarioID)
	if err != nil {
		return Perfil{}, err
	}
	resultado.Endereco = endereco

	return resultado, nil
}

// O contrato atual retorna o endereço inicial.
// Enquanto não existir identificador de endereço inicial,
// exigimos um único endereço para evitar seleção arbitrária.
func consultarEndereco(
	ctx context.Context,
	db consultadorSQL,
	usuarioID string,
) (Endereco, error) {
	const consulta = `
		SELECT
			cep, logradouro, numero, complemento,
			bairro, cidade, estado
		FROM public.endereco
		WHERE usuario_id = $1::uuid
		LIMIT 2
	`

	rows, err := db.Query(ctx, consulta, usuarioID)
	if err != nil {
		return Endereco{}, fmt.Errorf("consultar endereço: %w", err)
	}
	defer rows.Close()

	var resultado Endereco
	quantidade := 0

	for rows.Next() {
		quantidade++

		if quantidade > 1 {
			return Endereco{}, errors.New(
				"mais de um endereço sem definição do endereço inicial",
			)
		}

		var cep, logradouro, numero, complemento sql.NullString

		err = rows.Scan(
			&cep,
			&logradouro,
			&numero,
			&complemento,
			&resultado.Bairro,
			&resultado.Cidade,
			&resultado.Estado,
		)
		if err != nil {
			return Endereco{}, fmt.Errorf("ler endereço: %w", err)
		}

		if !cep.Valid || !logradouro.Valid || !numero.Valid {
			return Endereco{}, errors.New(
				"endereço inicial incompleto",
			)
		}

		resultado.CEP = cep.String
		resultado.Logradouro = logradouro.String
		resultado.Numero = numero.String

		if complemento.Valid {
			resultado.Complemento = &complemento.String
		}
	}

	if err := rows.Err(); err != nil {
		return Endereco{}, fmt.Errorf("percorrer endereços: %w", err)
	}

	if quantidade != 1 {
		return Endereco{}, errors.New(
			"perfil sem endereço inicial",
		)
	}

	return resultado, nil
}
