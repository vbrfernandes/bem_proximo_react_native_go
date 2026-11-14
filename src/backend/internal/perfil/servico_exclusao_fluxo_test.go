package perfil

import (
	"context"
	"errors"
	"reflect"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
)

const usuarioExclusaoTeste = "550e8400-e29b-41d4-a716-446655440001"

type repositorioExclusaoFake struct {
	passos        *[]string
	erroSolicitar error
	erroConcluir  error
	jaPendente    bool
}

func (f *repositorioExclusaoFake) SolicitarExclusao(
	_ context.Context,
	_ string,
) (bool, error) {
	*f.passos = append(*f.passos, "solicitar")
	return f.jaPendente, f.erroSolicitar
}

func (f *repositorioExclusaoFake) ConcluirExclusao(
	_ context.Context,
	_ string,
) error {
	*f.passos = append(*f.passos, "concluir")
	return f.erroConcluir
}

type administradorExclusaoFake struct {
	passos *[]string
	erro   error
}

func (f *administradorExclusaoFake) ExcluirUsuarioLogicamente(
	_ context.Context,
	_ string,
) error {
	*f.passos = append(*f.passos, "supabase")
	return f.erro
}

func TestServicoExclusaoExecutaNaOrdemCorreta(t *testing.T) {
	var passos []string

	servico := NovoServicoExclusao(
		&repositorioExclusaoFake{passos: &passos},
		&administradorExclusaoFake{passos: &passos},
	)

	err := servico.ExcluirConta(
		context.Background(),
		usuarioExclusaoTeste,
	)
	if err != nil {
		t.Fatal(err)
	}

	esperado := []string{"solicitar", "supabase", "concluir"}

	if !reflect.DeepEqual(passos, esperado) {
		t.Fatalf("passos = %v; esperado %v", passos, esperado)
	}
}

func TestServicoExclusaoInterrompeEmCasoDeFalha(t *testing.T) {
	falha := errors.New("falha simulada")

	casos := []struct {
		nome            string
		erroSolicitar   error
		erroSupabase    error
		erroConcluir    error
		passosEsperados []string
	}{
		{
			nome:            "falha na solicitacao",
			erroSolicitar:   falha,
			passosEsperados: []string{"solicitar"},
		},
		{
			nome:            "falha no Supabase",
			erroSupabase:    falha,
			passosEsperados: []string{"solicitar", "supabase"},
		},
		{
			nome:            "falha na conclusao",
			erroConcluir:    falha,
			passosEsperados: []string{"solicitar", "supabase", "concluir"},
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			var passos []string

			servico := NovoServicoExclusao(
				&repositorioExclusaoFake{
					passos:        &passos,
					erroSolicitar: caso.erroSolicitar,
					erroConcluir:  caso.erroConcluir,
				},
				&administradorExclusaoFake{
					passos: &passos,
					erro:   caso.erroSupabase,
				},
			)

			err := servico.ExcluirConta(
				context.Background(),
				usuarioExclusaoTeste,
			)

			if !errors.Is(err, falha) {
				t.Fatalf("erro esperado nao retornado: %v", err)
			}

			if !reflect.DeepEqual(passos, caso.passosEsperados) {
				t.Fatalf(
					"passos = %v; esperado %v",
					passos,
					caso.passosEsperados,
				)
			}
		})
	}
}

func TestServicoExclusaoPermiteNovaTentativaAposFalhaNoBanco(t *testing.T) {
	var passos []string

	falha := errors.New("falha simulada no banco")

	repositorio := &repositorioExclusaoFake{
		passos:       &passos,
		erroConcluir: falha,
	}
	administrador := &administradorExclusaoFake{
		passos: &passos,
	}

	servico := NovoServicoExclusao(
		repositorio,
		administrador,
	)

	// Primeira tentativa: Supabase responde com sucesso,
	// mas a conclusao no PostgreSQL falha.
	err := servico.ExcluirConta(
		context.Background(),
		usuarioExclusaoTeste,
	)

	if !errors.Is(err, falha) {
		t.Fatalf("esperada falha do banco: %v", err)
	}

	// Simula a recuperacao do PostgreSQL.
	repositorio.erroConcluir = nil

	// Segunda tentativa: o servico deve executar
	// novamente o fluxo e concluir sem erro.
	err = servico.ExcluirConta(
		context.Background(),
		usuarioExclusaoTeste,
	)
	if err != nil {
		t.Fatalf("retomada deveria concluir: %v", err)
	}

	esperado := []string{
		"solicitar", "supabase", "concluir",
		"solicitar", "supabase", "concluir",
	}

	if !reflect.DeepEqual(passos, esperado) {
		t.Fatalf("passos = %v; esperado %v", passos, esperado)
	}
}

func TestServicoExclusaoNaoConcluiQuandoAuthNaoEncontraUsuario(t *testing.T) {
	var passos []string

	servico := NovoServicoExclusao(
		&repositorioExclusaoFake{
			passos: &passos,
		},
		&administradorExclusaoFake{
			passos: &passos,
			erro:   auth.ErrAdminUsuarioNaoEncontrado,
		},
	)

	err := servico.ExcluirConta(
		context.Background(),
		usuarioExclusaoTeste,
	)

	if !errors.Is(err, auth.ErrAdminUsuarioNaoEncontrado) {
		t.Fatalf("esperado erro de identidade ausente: %v", err)
	}

	// Um 404 nao autoriza concluir a exclusao no banco.
	esperado := []string{"solicitar", "supabase"}

	if !reflect.DeepEqual(passos, esperado) {
		t.Fatalf(
			"exclusao nao deveria ser concluida: %v",
			passos,
		)
	}
}

// Reproduz uma exclusao bem-sucedida no Auth, seguida de falha
// na gravacao final no banco e resposta 404 na retomada.
func TestServicoExclusaoRetomaQuandoSupabaseResponde404(t *testing.T) {
	var passos []string
	falhaBanco := errors.New("falha simulada no commit do banco")
	repositorio := &repositorioExclusaoFake{
		passos:       &passos,
		erroConcluir: falhaBanco,
	}
	administrador := &administradorExclusaoFake{passos: &passos}
	servico := NovoServicoExclusao(repositorio, administrador)

	if err := servico.ExcluirConta(context.Background(), usuarioExclusaoTeste); !errors.Is(err, falhaBanco) {
		t.Fatalf("primeira tentativa deveria falhar no banco: %v", err)
	}

	// A solicitacao ficou persistida. O Auth ja excluiu a identidade.
	repositorio.jaPendente = true
	repositorio.erroConcluir = nil
	administrador.erro = auth.ErrAdminUsuarioNaoEncontrado

	if err := servico.ExcluirConta(context.Background(), usuarioExclusaoTeste); err != nil {
		t.Fatalf("retomada deveria concluir apos 404: %v", err)
	}

	esperado := []string{
		"solicitar", "supabase", "concluir",
		"solicitar", "supabase", "concluir",
	}
	if !reflect.DeepEqual(passos, esperado) {
		t.Fatalf("passos = %v; esperado %v", passos, esperado)
	}
}

// A identidade ausente na primeira tentativa nao pode concluir
// o banco, ainda que o estado EXCLUSAO_SOLICITADA seja gravado.
func TestServicoExclusao404InicialNaoConclui(t *testing.T) {
	var passos []string
	repositorio := &repositorioExclusaoFake{passos: &passos}
	administrador := &administradorExclusaoFake{
		passos: &passos,
		erro:   auth.ErrAdminUsuarioNaoEncontrado,
	}
	err := NovoServicoExclusao(repositorio, administrador).ExcluirConta(
		context.Background(), usuarioExclusaoTeste,
	)
	if !errors.Is(err, auth.ErrAdminUsuarioNaoEncontrado) {
		t.Fatalf("primeiro 404 deveria ser propagado: %v", err)
	}
	if !reflect.DeepEqual(passos, []string{"solicitar", "supabase"}) {
		t.Fatalf("exclusao indevida: %v", passos)
	}
}
