package perfil

import (
	"context"
	"errors"
	"testing"
)

type listadorPendenciasFake struct {
	usuarios []string
	err      error
}

func (f *listadorPendenciasFake) ListarExclusoesPendentes(
	_ context.Context,
) ([]string, error) {
	return f.usuarios, f.err
}

type executorPendenciasFake struct {
	chamadas []string
	falhas   map[string]error
}

func (f *executorPendenciasFake) ExcluirConta(
	_ context.Context,
	usuarioID string,
) error {
	f.chamadas = append(f.chamadas, usuarioID)
	return f.falhas[usuarioID]
}

func TestRetomadaPendentesProcessaFalhasIndividuais(t *testing.T) {
	const usuario1 = "550e8400-e29b-41d4-a716-446655440001"
	const usuario2 = "550e8400-e29b-41d4-a716-446655440002"

	falha := errors.New("falha simulada")

	listador := &listadorPendenciasFake{
		usuarios: []string{usuario1, usuario2},
	}

	executor := &executorPendenciasFake{
		falhas: map[string]error{
			usuario1: falha,
		},
	}

	resultado, err := RetomarExclusoesPendentes(
		context.Background(),
		listador,
		executor,
	)
	if err != nil {
		t.Fatal(err)
	}

	if resultado.Encontradas != 2 || resultado.Concluidas != 1 {
		t.Fatalf("resultado inesperado: %+v", resultado)
	}

	if len(resultado.Falhas) != 1 ||
		resultado.Falhas[0].UsuarioID != usuario1 ||
		!errors.Is(resultado.Falhas[0].Err, falha) {
		t.Fatal("falha individual nao registrada")
	}

	if len(executor.chamadas) != 2 {
		t.Fatal("a segunda conta deveria ser processada")
	}
}

func TestRetomadaPendentesNaoExecutaSeListagemFalha(t *testing.T) {
	falha := errors.New("falha no banco")

	executor := &executorPendenciasFake{}

	_, err := RetomarExclusoesPendentes(
		context.Background(),
		&listadorPendenciasFake{err: falha},
		executor,
	)

	if !errors.Is(err, falha) {
		t.Fatalf("erro esperado: %v", err)
	}

	if len(executor.chamadas) != 0 {
		t.Fatal("nenhuma exclusao deveria executar")
	}
}

func TestRetomadaPendentesRespeitaCancelamento(t *testing.T) {
	ctx, cancelar := context.WithCancel(context.Background())
	cancelar()

	executor := &executorPendenciasFake{}

	_, err := RetomarExclusoesPendentes(
		ctx,
		&listadorPendenciasFake{
			usuarios: []string{"550e8400-e29b-41d4-a716-446655440001"},
		},
		executor,
	)

	if !errors.Is(err, context.Canceled) {
		t.Fatalf("esperado cancelamento: %v", err)
	}

	if len(executor.chamadas) != 0 {
		t.Fatal("contexto cancelado nao pode executar exclusoes")
	}
}
