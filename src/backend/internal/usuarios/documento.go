package usuarios

import (
	"context"
	"fmt"
	"strings"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/validacao"
	"github.com/jackc/pgx/v5"
)

type consultaDocumento interface {
	QueryRow(context.Context, string, ...any) pgx.Row
}

// Consulta apenas existência, sem carregar ou devolver dados do titular.
type ConsultaDocumentoPostgres struct{ banco consultaDocumento }

func NovaConsultaDocumentoPostgres(banco consultaDocumento) *ConsultaDocumentoPostgres {
	return &ConsultaDocumentoPostgres{banco: banco}
}

func (r *ConsultaDocumentoPostgres) DocumentoEmUso(ctx context.Context, tipo, documento string) (bool, error) {
	documento = strings.ToUpper(strings.NewReplacer(".", "", "-", "", "/", "", " ", "").Replace(documento))
	var consulta string
	switch {
	case tipo == "CPF" && validacao.ValidarCPF(documento):
		consulta = `SELECT EXISTS (SELECT 1 FROM public.usuario_cpf WHERE cpf = $1)`
	case tipo == "CNPJ" && validacao.ValidarCNPJ(documento):
		consulta = `SELECT EXISTS (SELECT 1 FROM public.usuario_cnpj WHERE cnpj = $1)`
	default:
		return false, ErrCadastroInvalido
	}
	var ocupado bool
	if err := r.banco.QueryRow(ctx, consulta, documento).Scan(&ocupado); err != nil {
		return false, fmt.Errorf("consultar elegibilidade do cadastro: %w", err)
	}
	return ocupado, nil
}
