package perfil

import (
	"bytes"
	"context"
	"errors"
	"sync"
	"testing"
)

type storagePerfilTeste struct {
	objetos sync.Map
	falhar  bool
}

func (s *storagePerfilTeste) Enviar(_ context.Context, k string, b []byte) error {
	s.objetos.Store(k, b)
	if s.falhar {
		return errors.New("timeout após upload")
	}
	return nil
}
func (s *storagePerfilTeste) Baixar(_ context.Context, k string) ([]byte, error) {
	b, ok := s.objetos.Load(k)
	if !ok {
		return nil, ErrSemFoto
	}
	return b.([]byte), nil
}
func (s *storagePerfilTeste) Remover(_ context.Context, k string) error {
	s.objetos.Delete(k)
	return nil
}

// Executado pela suíte existente de perfil para CPF e CNPJ.
func testarFotosPerfilCI(t *testing.T, ctx context.Context, repo *RepositorioPostgres, id string) {
	t.Helper()
	storage := &storagePerfilTeste{}
	f := Fotos{repo, storage}
	if _, err := f.Consultar(ctx, id); !errors.Is(err, ErrSemFoto) {
		t.Fatalf("perfil inicial: %v", err)
	}
	primeira := []byte("conteúdo processado")
	v, err := f.Alterar(ctx, id, primeira, "png")
	if err != nil || v == nil {
		t.Fatalf("incluir: %v", err)
	}
	p, err := repo.ConsultarPerfil(ctx, id)
	if err != nil {
		t.Fatal(err)
	}
	publica, err := f.ConsultarInstituicao(ctx, id)
	if p.Instituicao != nil {
		if err != nil || !bytes.Equal(publica, primeira) {
			t.Fatalf("foto institucional: %v", err)
		}
	} else if !errors.Is(err, ErrSemFoto) {
		t.Fatalf("foto pessoal exposta: %v", err)
	}
	storage.falhar = true
	if _, err = f.Alterar(ctx, id, []byte("órfão"), "png"); err == nil {
		t.Fatal("aceitou upload interrompido")
	}
	storage.falhar = false
	// O Storage de teste aceita a escrita, mas o CHECK do banco recusa a extensão.
	if _, err = f.Alterar(ctx, id, []byte("rollback"), "invalida"); err == nil {
		t.Fatal("referência inválida aceita pelo banco")
	}
	b, err := f.Consultar(ctx, id)
	if err != nil || !bytes.Equal(b, primeira) {
		t.Fatalf("perdeu a foto anterior: %v", err)
	}
	falhas := make(chan error, 2)
	for _, dados := range []string{"segunda", "terceira"} {
		go func() { _, e := f.Alterar(ctx, id, []byte(dados), "png"); falhas <- e }()
	}
	for range 2 {
		if e := <-falhas; e != nil {
			t.Fatal(e)
		}
	}
	if _, err = repo.pool.Exec(ctx, "UPDATE public.perfil_foto_limpeza SET tentar_apos=now() WHERE split_part(caminho,'/',1)=$1", id); err != nil {
		t.Fatal(err)
	}
	for {
		ok, e := f.LimparUma(ctx)
		if e != nil {
			t.Fatal(e)
		}
		if !ok {
			break
		}
	}
	b, err = f.Consultar(ctx, id)
	if err != nil || (string(b) != "segunda" && string(b) != "terceira") {
		t.Fatalf("limpeza afetou foto ativa: %v", err)
	}
	contagem := 0
	storage.objetos.Range(func(_, _ any) bool { contagem++; return true })
	if contagem != 1 {
		t.Fatalf("restaram %d objetos", contagem)
	}
	for range 2 {
		if _, err = f.Alterar(ctx, id, nil, ""); err != nil {
			t.Fatal(err)
		}
	}
	if _, err = f.Consultar(ctx, id); !errors.Is(err, ErrSemFoto) {
		t.Fatalf("remoção: %v", err)
	}
}
