package publicacoes

import (
	"context"
	"errors"
	"time"
)

// Servico aplica as regras de criação de publicações sobre o repositório.
type Servico struct {
	repositorio Repositorio
	agora       func() time.Time
}

func NovoServico(repositorio Repositorio) *Servico {
	if repositorio == nil {
		panic("repositório de publicações é obrigatório")
	}
	return &Servico{repositorio: repositorio, agora: time.Now}
}

// ListarCategorias devolve o catálogo fixo de categorias.
func (s *Servico) ListarCategorias(ctx context.Context) ([]Categoria, error) {
	return s.repositorio.ListarCategorias(ctx)
}

// Criar valida o corpo do POST e grava a publicação. criada=false indica que
// o mesmo envio já tinha sido gravado (o app repetiu a requisição).
func (s *Servico) Criar(ctx context.Context, usuarioID string, corpo []byte) (Publicacao, bool, error) {
	nova, err := DecodificarCriacao(corpo, s.agora())

	// A regra de data vale só para publicação nova: um reenvio do mesmo id,
	// gravado antes da data passar, devolve a publicação gravada (200).
	var passado *ErroDataPassada
	if errors.As(err, &passado) {
		pub, errBusca := s.repositorio.BuscarEnvio(ctx, usuarioID, passado.ID)
		switch {
		case errBusca == nil:
			return pub, false, nil
		case errors.Is(errBusca, ErrEnvioNaoEncontrado):
			return Publicacao{}, false, err
		default:
			return Publicacao{}, false, errBusca
		}
	}
	if err != nil {
		return Publicacao{}, false, err
	}
	return s.repositorio.Criar(ctx, usuarioID, nova)
}
