
package perfil

import (
	"context"
	"errors"
	"testing"
)

// Testa se o servico impede atualizacoes
// para contas que nao estejam ativas.
func TestServicoBloqueiaAtualizacaoDuranteExclusao(t *testing.T) {
	const usuarioID = "550e8400-e29b-41d4-a716-446655440001"

	casos := []struct {
		nome   string
		status StatusConta
	}{
		{
			nome:   "exclusao solicitada",
			status: StatusExclusaoSolicitada,
		},
		{
			nome:   "exclusao concluida",
			status: StatusExcluida,
		},
		{
			nome:   "status desconhecido",
			status: StatusConta("DESCONHECIDO"),
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {

			// Simula um perfil existente no banco.
			repositorio := &repositorioPerfilFake{
				atual: Perfil{
					ID:        usuarioID,
					TipoConta: ContaCPF,
					Status:    caso.status,
					DadosCPF: &DadosCPF{
						NomeCompleto: "Ana Costa",
						CPF:          "52998224725",
					},
				},
			}

			// Instancia o servico real.
			servico := NovoServico(repositorio)

			// Tenta alterar o perfil.
			_, err := servico.AtualizarPerfil(
				context.Background(),
				usuarioID,
				[]byte(`{"nome_completo":"Ana Maria Costa"}`),
			)

			// A operacao deve ser bloqueada.
			if !errors.Is(err, ErrContaExcluida) {
				t.Fatalf(
					"esperado ErrContaExcluida; recebido: %v",
					err,
				)
			}

			// Confirma que o usuario consultado
			// corresponde ao identificador informado.
			if repositorio.consultouCom != usuarioID {
				t.Fatal("usuario consultado incorretamente")
			}

			// Nenhuma atualizacao deve chegar
			// ao repositorio.
			if repositorio.totalAtualizacao != 0 {
				t.Fatal(
					"conta nao ativa nao pode ser atualizada",
				)
			}

			if repositorio.atualizouCom != "" {
				t.Fatal(
					"atualizacao indevida foi encaminhada",
				)
			}
		})
	}
}
