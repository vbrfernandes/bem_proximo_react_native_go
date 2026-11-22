
package perfil

import (
	"context"
	"errors"
	"fmt"
	"testing"

	"github.com/jackc/pgx/v5"
)

// Simula uma linha retornada pelo PostgreSQL.
type linhaPerfilBloqueadoFake struct {
	status string
}

func (l linhaPerfilBloqueadoFake) Scan(dest ...any) error {
	// A consulta atual retorna 17 colunas.
	if len(dest) != 17 {
		return fmt.Errorf(
			"esperadas 17 colunas; recebidas %d",
			len(dest),
		)
	}

	// Preenche apenas os valores necessarios
	// para testar a verificacao de status.
	*dest[0].(*string) = "550e8400-e29b-41d4-a716-446655440001"
	*dest[1].(*string) = "ana@example.org"
	*dest[3].(*string) = l.status

	return nil
}

// Simula as consultas utilizadas pelo repositorio.
type bancoPerfilBloqueadoFake struct {
	status             string
	usuarioConsultado  string
	consultasEnderecos int
}

func (b *bancoPerfilBloqueadoFake) QueryRow(
	_ context.Context,
	_ string,
	args ...any,
) pgx.Row {
	if len(args) == 1 {
		if id, ok := args[0].(string); ok {
			b.usuarioConsultado = id
		}
	}

	return linhaPerfilBloqueadoFake{
		status: b.status,
	}
}

func (b *bancoPerfilBloqueadoFake) Query(
	_ context.Context,
	_ string,
	_ ...any,
) (pgx.Rows, error) {
	b.consultasEnderecos++

	return nil, errors.New(
		"endereco nao deveria ser consultado",
	)
}

// Confirma o bloqueio no proprio repositorio.
func TestConsultarPerfilBloqueiaContasNaoAtivas(
	t *testing.T,
) {
	const usuarioID = "550e8400-e29b-41d4-a716-446655440001"

	casos := []struct {
		nome   string
		status string
	}{
		{
			nome:   "exclusao solicitada",
			status: "EXCLUSAO_SOLICITADA",
		},
		{
			nome:   "conta excluida",
			status: "EXCLUIDA",
		},
		{
			nome:   "status desconhecido",
			status: "DESCONHECIDO",
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			banco := &bancoPerfilBloqueadoFake{
				status: caso.status,
			}

			_, err := consultarPerfil(
				context.Background(),
				banco,
				usuarioID,
			)

			if !errors.Is(err, ErrContaExcluida) {
				t.Fatalf(
					"esperado ErrContaExcluida; recebido: %v",
					err,
				)
			}

			if banco.usuarioConsultado != usuarioID {
				t.Fatal(
					"consulta utilizou identificador incorreto",
				)
			}

			if banco.consultasEnderecos != 0 {
				t.Fatal(
					"conta bloqueada nao deveria consultar endereco",
				)
			}
		})
	}
}
