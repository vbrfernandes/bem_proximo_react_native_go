package perfil

import (
	"context"
	"fmt"
)

// RepositorioExclusao define as operacoes de status
// necessarias para excluir uma conta.
type RepositorioExclusao interface {
	SolicitarExclusao(ctx context.Context, usuarioID string) error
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
	if err := s.repositorio.SolicitarExclusao(ctx, usuarioID); err != nil {
		return fmt.Errorf("solicitar exclusao: %w", err)
	}

	if err := s.administrador.ExcluirUsuarioLogicamente(ctx, usuarioID); err != nil {
		return fmt.Errorf("excluir identidade no Supabase Auth: %w", err)
	}

	if err := s.repositorio.ConcluirExclusao(ctx, usuarioID); err != nil {
		return fmt.Errorf("concluir exclusao no PostgreSQL: %w", err)
	}

	return nil
}
