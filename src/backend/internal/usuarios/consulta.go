package usuarios

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
)

// ErrPerfilNaoEncontrado indica que a identidade ainda não tem perfil na aplicação.
var ErrPerfilNaoEncontrado = errors.New("perfil não encontrado")

// Perfil é o perfil gravado, com os dados controlados pelo servidor (timestamps e status).
type Perfil struct {
	ID           string
	Email        string
	Telefone     *string
	Status       string
	CriadoEm     time.Time
	AtualizadoEm time.Time
	ExcluidoEm   *time.Time
	Endereco     Endereco
	TipoConta    TipoConta
	DadosCPF     *DadosCPF
	DadosCNPJ    *DadosCNPJ
	Instituicao  *Instituicao
}

// consultorPerfil é a parte do pool usada para leitura. O pool real a implementa.
type consultorPerfil interface {
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
}

const consultaPerfil = `
SELECT u.id::text, u.email, u.telefone, u.status::text, u.criado_em, u.atualizado_em, u.excluido_em,
       c.nome_completo, c.cpf,
       cn.razao_social, cn.nome_fantasia, cn.cnpj,
       i.tipo_instituicao::text,
       e.cep, e.logradouro, e.numero, e.complemento, e.bairro, e.cidade, e.estado
FROM public.usuario u
LEFT JOIN public.usuario_cpf c ON c.usuario_id = u.id
LEFT JOIN public.usuario_cnpj cn ON cn.usuario_id = u.id
LEFT JOIN public.instituicao i ON i.usuario_cnpj_id = cn.usuario_id
LEFT JOIN LATERAL (
    SELECT cep, logradouro, numero, complemento, bairro, cidade, estado
    FROM public.endereco
    WHERE usuario_id = u.id
    LIMIT 1
) e ON true
WHERE u.id = $1`

// BuscarPerfil lê o perfil completo de uma identidade já cadastrada.
func (r *RepositorioPostgres) BuscarPerfil(ctx context.Context, id string) (Perfil, error) {
	consultor, ok := r.pool.(consultorPerfil)
	if !ok {
		return Perfil{}, errors.New("pool sem suporte a consulta de perfil")
	}

	var (
		perfil                               Perfil
		telefone, cpf, razao, fantasia, cnpj *string
		nomeCompleto, tipoInstituicao        *string
		cep, logradouro, numero, complemento *string
		bairro, cidade, estado               *string
	)

	err := consultor.QueryRow(ctx, consultaPerfil, id).Scan(
		&perfil.ID, &perfil.Email, &telefone, &perfil.Status,
		&perfil.CriadoEm, &perfil.AtualizadoEm, &perfil.ExcluidoEm,
		&nomeCompleto, &cpf,
		&razao, &fantasia, &cnpj,
		&tipoInstituicao,
		&cep, &logradouro, &numero, &complemento, &bairro, &cidade, &estado,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Perfil{}, ErrPerfilNaoEncontrado
	}
	if err != nil {
		return Perfil{}, err
	}

	perfil.Telefone = telefone
	perfil.Endereco = Endereco{
		CEP:         valorTexto(cep),
		Logradouro:  valorTexto(logradouro),
		Numero:      valorTexto(numero),
		Complemento: complemento,
		Bairro:      valorTexto(bairro),
		Cidade:      valorTexto(cidade),
		Estado:      valorTexto(estado),
	}

	if cpf != nil {
		perfil.TipoConta = ContaCPF
		perfil.DadosCPF = &DadosCPF{NomeCompleto: valorTexto(nomeCompleto), CPF: *cpf}
		return perfil, nil
	}

	perfil.TipoConta = ContaCNPJ
	perfil.DadosCNPJ = &DadosCNPJ{
		RazaoSocial:  valorTexto(razao),
		NomeFantasia: valorTexto(fantasia),
		CNPJ:         valorTexto(cnpj),
	}
	if tipoInstituicao != nil {
		perfil.Instituicao = &Instituicao{TipoInstituicao: *tipoInstituicao}
	}

	return perfil, nil
}

func valorTexto(valor *string) string {
	if valor == nil {
		return ""
	}
	return *valor
}
