package perfil

import (
	"context"
	"errors"
	"fmt"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
)

// RepositorioExclusao define as operacoes de status
// necessarias para excluir uma conta.
type RepositorioExclusao interface {
	// O bool informa se a solicitacao ja estava pendente antes desta chamada.
	SolicitarExclusao(ctx context.Context, usuarioID string) (bool, error)
	ConcluirExclusao(ctx context.Context, usuarioID string) error
}

// AdministradorExclusao define a operacao administrativa
// realizada exclusivamente no Supabase Auth.
type AdministradorExclusao interface {
	ExcluirUsuarioLogicamente(ctx context.Context, usuarioID string) error
}

// ServicoExclusao coordena PostgreSQL e Supabase Auth.
type ServicoExclusao struct {
	repositorio   RepositorioExclusao
	administrador AdministradorExclusao
}

func NovoServicoExclusao(
	repositorio RepositorioExclusao,
	administrador AdministradorExclusao,
) *ServicoExclusao {
	if repositorio == nil || administrador == nil {
		panic("repositorio e administrador de exclusao sao obrigatorios")
	}

	return &ServicoExclusao{
		repositorio:   repositorio,
		administrador: administrador,
	}
}

// ExcluirConta executa a exclusao em tres etapas.
// Caso ocorra falha intermediaria, o status
// EXCLUSAO_SOLICITADA permite identificar a pendencia.
func (s *ServicoExclusao) ExcluirConta(
	ctx context.Context,
	usuarioID string,
) error {
	jaPendente, err := s.repositorio.SolicitarExclusao(ctx, usuarioID)
	if err != nil {
		return fmt.Errorf("solicitar exclusao: %w", err)
	}

	if err := s.administrador.ExcluirUsuarioLogicamente(ctx, usuarioID); err != nil {
		// Se a operacao ja estava pendente, a identidade ausente
		// indica que nao ha mais conta no Auth a excluir. Uma
		// solicitacao nova nao pode tratar o primeiro 404 como sucesso.
		if !jaPendente || !errors.Is(err, auth.ErrAdminUsuarioNaoEncontrado) {
			return fmt.Errorf("excluir identidade no Supabase Auth: %w", err)
		}
	}

	if err := s.repositorio.ConcluirExclusao(ctx, usuarioID); err != nil {
		return fmt.Errorf("concluir exclusao no PostgreSQL: %w", err)
	}

	return nil
}
