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
			(SELECT split_part(f.caminho, '/', 2) FROM public.perfil_foto f WHERE f.usuario_id=u.id),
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
		&resultado.FotoPerfil,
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

	// Somente contas ATIVA podem consultar o perfil.
	// Contas em exclusao ou ja excluidas sao bloqueadas.
	if resultado.Status != StatusAtiva {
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

	// Recupera todos os endereços vinculados ao usuário.
	enderecos, err := consultarEnderecos(ctx, db, usuarioID)
	if err != nil {
		return Perfil{}, err
	}

	// Lista completa para clientes que suportam vários endereços.
	resultado.Enderecos = enderecos

	// `endereco` é o endereço principal (a consulta o coloca primeiro).
	// Se por algum motivo não houver principal, vale a ordem estável.
	resultado.Endereco = enderecos[0].Endereco

	return resultado, nil
}

// consultarEnderecos recupera todos os endereços de um usuário.
// O principal vem primeiro (#227); os demais seguem a ordem de criação.
// (cep IS NULL) e id mantêm a ordem estável para endereços antigos.
func consultarEnderecos(
	ctx context.Context,
	db consultadorSQL,
	usuarioID string,
) ([]EnderecoCadastrado, error) {
	const consulta = `
		SELECT
			id::text,
			cep,
			logradouro,
			numero,
			complemento,
			bairro,
			cidade,
			estado,
			principal
		FROM public.endereco
		WHERE usuario_id = $1::uuid
		ORDER BY principal DESC, (cep IS NULL) ASC, criado_em ASC, id ASC
	`

	rows, err := db.Query(ctx, consulta, usuarioID)
	if err != nil {
		return nil, fmt.Errorf("consultar endereços: %w", err)
	}
	defer rows.Close()

	enderecos := make([]EnderecoCadastrado, 0)

	for rows.Next() {
		var endereco EnderecoCadastrado

		var cep sql.NullString
		var logradouro sql.NullString
		var numero sql.NullString
		var complemento sql.NullString

		err := rows.Scan(
			&endereco.ID,
			&cep,
			&logradouro,
			&numero,
			&complemento,
			&endereco.Bairro,
			&endereco.Cidade,
			&endereco.Estado,
			&endereco.Principal,
		)

		if err != nil {
			return nil, fmt.Errorf(
				"ler endereço do perfil: %w", err,
			)
		}

		// O banco permite endereços apenas com
		// bairro, cidade e estado.
		// Campos opcionais ausentes ficam vazios.
		endereco.CEP = cep.String
		endereco.Logradouro = logradouro.String
		endereco.Numero = numero.String

		if complemento.Valid {
			valor := complemento.String
			endereco.Complemento = &valor
		}

		enderecos = append(enderecos, endereco)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf(
			"percorrer endereços: %w", err,
		)
	}

	if len(enderecos) == 0 {
		return nil, errors.New(
			"perfil sem endereço cadastrado",
		)
	}

	return enderecos, nil
}
