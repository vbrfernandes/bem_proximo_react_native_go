package perfil

import (
	"context"
	"errors"
)

// ListadorExclusoesPendentes fornece as contas
// que precisam ter a exclusao retomada.
type ListadorExclusoesPendentes interface {
	ListarExclusoesPendentes(ctx context.Context) ([]string, error)
}

// ExecutorExclusoesPendentes reutiliza o servico
// de exclusao ja existente.
type ExecutorExclusoesPendentes interface {
	ExcluirConta(ctx context.Context, usuarioID string) error
}

type FalhaRetomada struct {
	UsuarioID string
	Err       error
}

type ResultadoRetomada struct {
	Encontradas int
	Concluidas  int
	Falhas      []FalhaRetomada
}

// RetomarExclusoesPendentes processa uma lista de contas
// pendentes. Uma falha individual nao interrompe as demais.
//
// Esta funcao deve ser acionada somente por um fluxo
// administrativo autorizado, nunca automaticamente pelo usuario.
func RetomarExclusoesPendentes(
	ctx context.Context,
	listador ListadorExclusoesPendentes,
	executor ExecutorExclusoesPendentes,
) (ResultadoRetomada, error) {
	var resultado ResultadoRetomada

	if listador == nil || executor == nil {
		return resultado, errors.New(
			"dependencias de recuperacao obrigatorias",
		)
	}

	if err := ctx.Err(); err != nil {
		return resultado, err
	}

	usuarios, err := listador.ListarExclusoesPendentes(ctx)
	if err != nil {
		return resultado, err
	}

	resultado.Encontradas = len(usuarios)

	for _, usuarioID := range usuarios {
		if err := ctx.Err(); err != nil {
			return resultado, err
		}

		err := executor.ExcluirConta(ctx, usuarioID)

		if err != nil {
			if ctx.Err() != nil {
				return resultado, ctx.Err()
			}

			resultado.Falhas = append(
				resultado.Falhas,
				FalhaRetomada{
					UsuarioID: usuarioID,
					Err:       err,
				},
			)
			continue
		}

		resultado.Concluidas++
	}

	return resultado, nil
}
