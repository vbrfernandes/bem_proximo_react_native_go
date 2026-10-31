package perfil

import (
	"context"
	"errors"
	"testing"
)

// Repositório simulado, sem conexão com PostgreSQL.
type repositorioPerfilFake struct {
	atual            Perfil
	depois           Perfil
	errConsulta      error
	errAtualizacao   error
	consultouCom     string
	atualizouCom     string
	dadosRecebidos   AtualizacaoValidada
	totalAtualizacao int
}

func (f *repositorioPerfilFake) ConsultarPerfil(
	_ context.Context,
	id string,
) (Perfil, error) {
	f.consultouCom = id

	if f.errConsulta != nil {
		return Perfil{}, f.errConsulta
	}

	return f.atual, nil
}

func (f *repositorioPerfilFake) AtualizarPerfil(
	_ context.Context,
	id string,
	dados AtualizacaoValidada,
) (Perfil, error) {
	f.totalAtualizacao++
	f.atualizouCom = id
	f.dadosRecebidos = dados

	if f.errAtualizacao != nil {
		return Perfil{}, f.errAtualizacao
	}

	return f.depois, nil
}

func TestServicoAtualizarPerfilValido(t *testing.T) {
	const id = "550e8400-e29b-41d4-a716-446655440001"

	repositorio := &repositorioPerfilFake{
		atual: Perfil{
			ID:        id,
			TipoConta: ContaCPF,
			Status:    StatusAtiva,
			DadosCPF: &DadosCPF{
				NomeCompleto: "Ana Costa",
				CPF:          "52998224725",
			},
		},
		depois: Perfil{
			ID:        id,
			TipoConta: ContaCPF,
			Status:    StatusAtiva,
			DadosCPF: &DadosCPF{
				NomeCompleto: "Ana Maria Costa",
				CPF:          "52998224725",
			},
		},
	}

	servico := NovoServico(repositorio)

	resultado, err := servico.AtualizarPerfil(
		context.Background(),
		id,
		[]byte(`{
			"nome_completo":"Ana Maria Costa",
			"telefone":null
		}`),
	)

	if err != nil {
		t.Fatal(err)
	}

	if repositorio.consultouCom != id ||
		repositorio.atualizouCom != id {
		t.Fatal("UUID incorreto na persistência")
	}

	if repositorio.totalAtualizacao != 1 {
		t.Fatal("atualização deveria ocorrer uma vez")
	}

	dados := repositorio.dadosRecebidos

	if dados.NomeCompleto == nil ||
		*dados.NomeCompleto != "Ana Maria Costa" {
		t.Fatal("nome atualizado incorretamente")
	}

	if !dados.TelefoneInformado || dados.Telefone != nil {
		t.Fatal("telefone null não foi preservado")
	}

	if resultado.DadosCPF.NomeCompleto != "Ana Maria Costa" {
		t.Fatal("serviço não retornou o perfil atualizado")
	}
}

func TestServicoNaoPersisteDadosInvalidos(t *testing.T) {
	casos := []struct {
		nome  string
		corpo string
	}{
		{
			"campo proibido",
			`{"usuario_id":"outro-usuario"}`,
		},
		{
			"campo incompatível",
			`{"razao_social":"Empresa Exemplo"}`,
		},
		{
			"nome inválido",
			`{"nome_completo":"Ana"}`,
		},
		{
			"PATCH vazio",
			`{}`,
		},
		{
			"JSON inválido",
			`{"nome_completo":`,
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			repositorio := &repositorioPerfilFake{
				atual: Perfil{
					TipoConta: ContaCPF,
					Status:    StatusAtiva,
				},
			}

			servico := NovoServico(repositorio)

			_, err := servico.AtualizarPerfil(
				context.Background(),
				"usuario-autenticado",
				[]byte(caso.corpo),
			)

			if err == nil {
				t.Fatal("requisição inválida deveria falhar")
			}

			if repositorio.totalAtualizacao != 0 {
				t.Fatal("dados inválidos foram enviados à persistência")
			}
		})
	}
}

func TestServicoNaoAtualizaPerfilInexistente(t *testing.T) {
	repositorio := &repositorioPerfilFake{
		errConsulta: ErrPerfilNaoEncontrado,
	}

	servico := NovoServico(repositorio)

	_, err := servico.AtualizarPerfil(
		context.Background(),
		"usuario-autenticado",
		[]byte(`{"nome_completo":"Ana Costa"}`),
	)

	if !errors.Is(err, ErrPerfilNaoEncontrado) {
		t.Fatalf("erro esperado: perfil não encontrado; recebido: %v", err)
	}

	if repositorio.totalAtualizacao != 0 {
		t.Fatal("não deveria atualizar perfil inexistente")
	}
}

func TestServicoBloqueiaContaExcluida(t *testing.T) {
	repositorio := &repositorioPerfilFake{
		atual: Perfil{
			TipoConta: ContaCPF,
			Status:    StatusExcluida,
		},
	}

	servico := NovoServico(repositorio)

	_, err := servico.AtualizarPerfil(
		context.Background(),
		"usuario-autenticado",
		[]byte(`{"nome_completo":"Ana Costa"}`),
	)

	if !errors.Is(err, ErrContaExcluida) {
		t.Fatalf("esperado conta excluída; recebido: %v", err)
	}

	if repositorio.totalAtualizacao != 0 {
		t.Fatal("conta excluída não pode ser atualizada")
	}
}

func TestServicoPropagaFalhaDePersistencia(t *testing.T) {
	falha := errors.New("falha simulada de banco")

	repositorio := &repositorioPerfilFake{
		atual: Perfil{
			TipoConta: ContaCPF,
			Status:    StatusAtiva,
		},
		errAtualizacao: falha,
	}

	servico := NovoServico(repositorio)

	_, err := servico.AtualizarPerfil(
		context.Background(),
		"usuario-autenticado",
		[]byte(`{"nome_completo":"Ana Costa"}`),
	)

	if !errors.Is(err, falha) {
		t.Fatalf("falha de persistência não propagada: %v", err)
	}
}
