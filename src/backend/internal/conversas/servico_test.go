package conversas

import (
	"context"
	"errors"
	"strings"
	"testing"
)

// repositorioFalso só registra o que o serviço repassou.
type repositorioFalso struct {
	publicacao, conversa, mensagemID, conteudo string
}

func (r *repositorioFalso) Listar(context.Context, string) ([]Conversa, error) { return nil, nil }

func (r *repositorioFalso) Buscar(_ context.Context, _ string, conversaID string) (Conversa, error) {
	r.conversa = conversaID
	return Conversa{}, nil
}

func (r *repositorioFalso) Abrir(_ context.Context, _ string, publicacaoID string) (Conversa, bool, error) {
	r.publicacao = publicacaoID
	return Conversa{}, true, nil
}

func (r *repositorioFalso) ListarMensagens(_ context.Context, _ string, conversaID string) ([]Mensagem, error) {
	r.conversa = conversaID
	return nil, nil
}

func (r *repositorioFalso) Enviar(_ context.Context, _, conversaID, mensagemID, conteudo string) (Mensagem, bool, error) {
	r.conversa, r.mensagemID, r.conteudo = conversaID, mensagemID, conteudo
	return Mensagem{}, true, nil
}

func (r *repositorioFalso) MarcarComoLidas(_ context.Context, _, conversaID string) error {
	r.conversa = conversaID
	return nil
}

const (
	uuidA = "1B9D6BCD-BBFD-4B2D-9B5D-AB8DFBBD4BED"
	uuidB = "c0a7e0a1-0000-4000-8000-000000000001"
)

func campos(t *testing.T, err error) map[string]string {
	t.Helper()
	var erroCampos *ErroValidacao
	if !errors.As(err, &erroCampos) {
		t.Fatalf("esperava ErroValidacao, veio %v", err)
	}
	return erroCampos.Campos
}

func TestAbrirValidaPublicacao(t *testing.T) {
	repo := &repositorioFalso{}
	s := NovoServico(repo)
	ctx := context.Background()

	if _, _, err := s.Abrir(ctx, "u", []byte(`{"publicacao_id":"`+uuidA+`"}`)); err != nil {
		t.Fatalf("não esperava erro: %v", err)
	}
	if repo.publicacao != strings.ToLower(uuidA) {
		t.Fatalf("id deveria ir em minúsculas: %q", repo.publicacao)
	}

	if _, _, err := s.Abrir(ctx, "u", []byte(`{}`)); campos(t, err)["publicacao_id"] == "" {
		t.Fatal("publicacao_id obrigatório")
	}
	if _, _, err := s.Abrir(ctx, "u", []byte(`{"publicacao_id":"x"}`)); campos(t, err)["publicacao_id"] == "" {
		t.Fatal("publicacao_id precisa ser UUID")
	}
	if _, _, err := s.Abrir(ctx, "u", []byte(`{"publicacao_id":"`+uuidA+`","outro":1}`)); campos(t, err)["outro"] == "" {
		t.Fatal("campo extra deveria ser recusado")
	}
	if _, _, err := s.Abrir(ctx, "u", []byte(`[]`)); !errors.Is(err, ErrJSONInvalido) {
		t.Fatalf("esperava ErrJSONInvalido, veio %v", err)
	}
}

func TestEnviarValidaMensagem(t *testing.T) {
	repo := &repositorioFalso{}
	s := NovoServico(repo)
	ctx := context.Background()

	if _, _, err := s.Enviar(ctx, "u", uuidB, []byte(`{"id":"`+uuidA+`","conteudo":"  Oi, ainda tem?  "}`)); err != nil {
		t.Fatalf("não esperava erro: %v", err)
	}
	if repo.conteudo != "Oi, ainda tem?" || repo.mensagemID != strings.ToLower(uuidA) {
		t.Fatalf("repasse incorreto: %+v", repo)
	}

	casos := map[string]string{
		`{"conteudo":"oi"}`:                       "id",
		`{"id":"x","conteudo":"oi"}`:              "id",
		`{"id":"` + uuidA + `"}`:                  "conteudo",
		`{"id":"` + uuidA + `","conteudo":"   "}`: "conteudo",
		`{"id":"` + uuidA + `","conteudo":1}`:     "conteudo",
		`{"id":"` + uuidA + `","conteudo":"` + strings.Repeat("a", MensagemMax+1) + `"}`: "conteudo",
	}
	for corpo, campo := range casos {
		_, _, err := s.Enviar(ctx, "u", uuidB, []byte(corpo))
		if campos(t, err)[campo] == "" {
			t.Errorf("%.60s: esperava erro em %s", corpo, campo)
		}
	}
}

func TestIDDeConversaInvalidoEhNaoEncontrada(t *testing.T) {
	s := NovoServico(&repositorioFalso{})
	ctx := context.Background()
	if _, err := s.Buscar(ctx, "u", "nao-e-uuid"); !errors.Is(err, ErrConversaNaoEncontrada) {
		t.Fatalf("buscar: %v", err)
	}
	if _, err := s.ListarMensagens(ctx, "u", "nao-e-uuid"); !errors.Is(err, ErrConversaNaoEncontrada) {
		t.Fatalf("listar: %v", err)
	}
	if _, _, err := s.Enviar(ctx, "u", "x", []byte(`{}`)); !errors.Is(err, ErrConversaNaoEncontrada) {
		t.Fatalf("enviar: %v", err)
	}
	if err := s.MarcarComoLidas(ctx, "u", "x"); !errors.Is(err, ErrConversaNaoEncontrada) {
		t.Fatalf("marcar: %v", err)
	}
}
