package enderecos

import (
	"context"
	"errors"
	"testing"
)

const (
	usuarioTeste  = "550e8400-e29b-41d4-a716-446655440001"
	enderecoTeste = "7f1d2c3b-4a5e-4f60-8b71-92a3b4c5d6e7"
)

// repositorioFake registra as chamadas, sem banco.
type repositorioFake struct {
	chamadas  int
	atual     Dados
	gravado   Dados
	pertence  bool
	usuarioID string
}

func (f *repositorioFake) Listar(_ context.Context, usuarioID string) ([]Endereco, error) {
	f.chamadas++
	f.usuarioID = usuarioID
	return []Endereco{}, nil
}

func (f *repositorioFake) Criar(_ context.Context, usuarioID string, dados Dados) (Endereco, error) {
	f.chamadas++
	f.usuarioID = usuarioID
	f.gravado = dados
	return Endereco{ID: enderecoTeste}, nil
}

func (f *repositorioFake) Atualizar(
	_ context.Context,
	usuarioID, _ string,
	aplicar func(Dados) (Dados, error),
) (Endereco, error) {
	f.chamadas++
	f.usuarioID = usuarioID
	novo, err := aplicar(f.atual)
	if err != nil {
		return Endereco{}, err
	}
	f.gravado = novo
	return Endereco{ID: enderecoTeste}, nil
}

func (f *repositorioFake) DefinirPrincipal(_ context.Context, usuarioID, id string) (Endereco, error) {
	f.chamadas++
	f.usuarioID = usuarioID
	return Endereco{ID: id, Principal: true}, nil
}

func (f *repositorioFake) PertenceAoUsuario(_ context.Context, usuarioID, _ string) (bool, error) {
	f.chamadas++
	f.usuarioID = usuarioID
	return f.pertence, nil
}

func TestServicoCriarValidaAntesDoBanco(t *testing.T) {
	repo := &repositorioFake{}
	_, err := NovoServico(repo).Criar(context.Background(), usuarioTeste, []byte(`{"cep":"1"}`))
	if !errors.Is(err, ErrDadosInvalidos) || repo.chamadas != 0 {
		t.Fatalf("dado inválido não deveria chegar ao banco: %v, %d chamadas", err, repo.chamadas)
	}

	if _, err := NovoServico(repo).Criar(context.Background(), usuarioTeste, []byte(corpoValido)); err != nil {
		t.Fatalf("criar: %v", err)
	}
	if repo.usuarioID != usuarioTeste || repo.gravado.CEP != "30140071" {
		t.Fatalf("gravou dados errados: %+v", repo)
	}
}

func TestServicoIDInvalidoNaoChegaAoBanco(t *testing.T) {
	repo := &repositorioFake{}
	servico := NovoServico(repo)
	ctx := context.Background()

	for _, id := range []string{"", "abc", "1; DROP TABLE endereco", enderecoTeste + "0"} {
		if _, err := servico.DefinirPrincipal(ctx, usuarioTeste, id); !errors.Is(err, ErrEnderecoNaoEncontrado) {
			t.Fatalf("principal %q: %v", id, err)
		}
		if _, err := servico.Atualizar(ctx, usuarioTeste, id, []byte(`{"numero":"1"}`)); !errors.Is(err, ErrEnderecoNaoEncontrado) {
			t.Fatalf("atualizar %q: %v", id, err)
		}
		if pertence, err := servico.PertenceAoUsuario(ctx, usuarioTeste, id); pertence || err != nil {
			t.Fatalf("pertence %q: %v %v", id, pertence, err)
		}
	}
	if repo.chamadas != 0 {
		t.Fatalf("id inválido chegou ao banco %d vezes", repo.chamadas)
	}
}

func TestServicoAtualizarAplicaSobreAtual(t *testing.T) {
	repo := &repositorioFake{atual: dadosAtuais()}
	_, err := NovoServico(repo).Atualizar(
		context.Background(), usuarioTeste, enderecoTeste, []byte(`{"numero":"999"}`),
	)
	if err != nil {
		t.Fatalf("atualizar: %v", err)
	}
	if repo.gravado.Numero != "999" || repo.gravado.Bairro != "Funcionários" {
		t.Fatalf("gravou dados errados: %+v", repo.gravado)
	}
}

func TestServicoPertenceAoUsuario(t *testing.T) {
	repo := &repositorioFake{pertence: true}
	pertence, err := NovoServico(repo).PertenceAoUsuario(context.Background(), usuarioTeste, enderecoTeste)
	if err != nil || !pertence || repo.usuarioID != usuarioTeste {
		t.Fatalf("pertence: %v %v", pertence, err)
	}
}
