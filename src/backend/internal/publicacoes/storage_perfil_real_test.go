package publicacoes

import (
	"bytes"
	"context"
	"crypto/rand"
	"fmt"
	"image"
	"image/png"
	"os"
	"testing"
	"time"
)

// Opt-in: usa objeto sintético independente das fotos de usuários e limpa ao final.
func TestStoragePerfilReal(t *testing.T) {
	if os.Getenv("BEMPROXIMO_TEST_STORAGE_CONFIRM") != "sim" {
		t.Skip("Defina BEMPROXIMO_TEST_STORAGE_CONFIRM=sim e as credenciais do backend para executar o teste real")
	}
	storage, err := NovoStoragePerfil(os.Getenv("SUPABASE_URL"), os.Getenv("SUPABASE_SECRET_KEY"))
	if err != nil {
		t.Fatal(err)
	}
	uuid := func() string {
		var b [16]byte
		if _, err := rand.Read(b[:]); err != nil {
			t.Fatal(err)
		}
		b[6] = (b[6] & 15) | 64
		b[8] = (b[8] & 63) | 128
		return fmt.Sprintf("%x-%x-%x-%x-%x", b[:4], b[4:6], b[6:8], b[8:10], b[10:])
	}
	caminho := uuid() + "/" + uuid() + ".png"
	t.Cleanup(func() {
		ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
		defer cancel()
		if err := storage.Remover(ctx, caminho); err != nil {
			t.Errorf("limpeza do objeto sintético: %v", err)
		}
	})
	ctx, cancel := context.WithTimeout(context.Background(), 90*time.Second)
	defer cancel()
	var foto bytes.Buffer
	if err := png.Encode(&foto, image.NewRGBA(image.Rect(0, 0, 8, 8))); err != nil {
		t.Fatal(err)
	}
	if err := storage.Enviar(ctx, caminho, foto.Bytes()); err != nil {
		t.Fatal(err)
	}
	recebida, err := storage.Baixar(ctx, caminho)
	if err != nil || !bytes.Equal(recebida, foto.Bytes()) {
		t.Fatalf("download divergente: %v", err)
	}
	if err := storage.Remover(ctx, caminho); err != nil {
		t.Fatal(err)
	}
	if _, err := storage.Baixar(ctx, caminho); err == nil {
		t.Fatal("objeto removido ainda disponível")
	}
}
