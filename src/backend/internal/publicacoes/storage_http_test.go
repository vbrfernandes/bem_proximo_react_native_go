package publicacoes

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"
)

const caminhoStorageTeste = "550e8400-e29b-41d4-a716-446655440001/" +
	"550e8400-e29b-41d4-a716-446655440002.png"

func novoStorageHTTPTeste(
	t *testing.T,
	handler http.HandlerFunc,
	chave string,
) *StorageFotos {
	t.Helper()

	servidor := httptest.NewTLSServer(handler)

	t.Cleanup(servidor.Close)

	storage, err := NovoStorageFotos(
		servidor.URL,
		chave,
	)

	if err != nil {
		t.Fatal(err)
	}

	// Confia exclusivamente no certificado do
	// servidor descartável durante os testes.
	storage.client.Transport = servidor.Client().Transport

	return storage
}

func TestStorageFotosOperacoesHTTP(t *testing.T) {
	dados := gerarPNGTeste(t, 100)

	casos := []struct {
		nome          string
		chave         string
		authorization string
	}{
		{
			"chave secreta moderna",
			"sb_secret_chave_ficticia",
			"",
		},
		{
			"service role legado",
			"teste.jwt.ficticio",
			"Bearer teste.jwt.ficticio",
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			var chamadas atomic.Int32

			storage := novoStorageHTTPTeste(
				t,
				func(w http.ResponseWriter, r *http.Request) {
					chamadas.Add(1)

					if r.Header.Get("apikey") != caso.chave {
						t.Error("apikey incorreta")
					}

					if r.Header.Get("Authorization") != caso.authorization {
						t.Error("Authorization incorreto")
					}

					switch r.Method {
					case http.MethodPost:
						esperado := "/storage/v1/object/" +
							BucketFotosPublicacoes +
							"/" + caminhoStorageTeste

						if r.URL.Path != esperado {
							t.Errorf("rota de envio incorreta: %s", r.URL.Path)
						}

						if r.Header.Get("Content-Type") != "image/png" {
							t.Error("Content-Type incorreto")
						}

						if r.Header.Get("x-upsert") != "false" {
							t.Error("upload permite sobrescrita")
						}

						corpo, err := io.ReadAll(r.Body)

						if err != nil || !bytes.Equal(corpo, dados) {
							t.Error("conteúdo enviado incorretamente")
						}

						w.WriteHeader(http.StatusOK)

					case http.MethodGet:
						esperado := "/storage/v1/object/authenticated/" +
							BucketFotosPublicacoes +
							"/" + caminhoStorageTeste

						if r.URL.Path != esperado {
							t.Errorf("rota de download incorreta: %s", r.URL.Path)
						}

						w.Header().Set("Content-Type", "image/png")

						_, _ = w.Write(dados)

					case http.MethodDelete:
						esperado := "/storage/v1/object/" +
							BucketFotosPublicacoes

						if r.URL.Path != esperado {
							t.Errorf("rota de exclusão incorreta: %s", r.URL.Path)
						}

						if r.Header.Get("Content-Type") != "application/json" {
							t.Error("Content-Type da exclusão incorreto")
						}

						var corpo struct {
							Prefixes []string `json:"prefixes"`
						}

						err := json.NewDecoder(r.Body).Decode(&corpo)

						if err != nil ||
							len(corpo.Prefixes) != 1 ||
							corpo.Prefixes[0] != caminhoStorageTeste {
							t.Error("caminho de exclusão incorreto")
						}

						w.Header().Set("Content-Type", "application/json")

						_, _ = w.Write([]byte(`[]`))

					default:
						t.Errorf("método inesperado: %s", r.Method)

						w.WriteHeader(http.StatusMethodNotAllowed)
					}
				},
				caso.chave,
			)

			ctx := context.Background()

			if err := storage.Enviar(
				ctx, caminhoStorageTeste, dados,
			); err != nil {
				t.Fatalf("envio: %v", err)
			}

			conteudo, err := storage.Baixar(
				ctx, caminhoStorageTeste,
			)

			if err != nil || !bytes.Equal(conteudo, dados) {
				t.Fatalf("download: %v", err)
			}

			if err := storage.Remover(
				ctx, caminhoStorageTeste,
			); err != nil {
				t.Fatalf("remoção: %v", err)
			}

			if chamadas.Load() != 3 {
				t.Fatalf(
					"esperadas 3 requisições; recebidas %d",
					chamadas.Load(),
				)
			}
		})
	}
}

func TestStorageFotosTrataFalhasHTTP(t *testing.T) {
	dados := gerarPNGTeste(t, 100)

	casos := []struct {
		nome   string
		status int
	}{
		{"credencial rejeitada", 401},
		{"acesso proibido", 403},
		{"objeto inexistente", 404},
		{"conflito", 409},
		{"erro interno", 500},
		{"serviço indisponível", 503},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			storage := novoStorageHTTPTeste(
				t,
				func(w http.ResponseWriter, r *http.Request) {
					w.WriteHeader(caso.status)

					_, _ = w.Write([]byte(
						`{"message":"erro fictício do provedor"}`,
					))
				},
				"sb_secret_chave_ficticia",
			)

			ctx := context.Background()

			if err := storage.Enviar(
				ctx, caminhoStorageTeste, dados,
			); !errors.Is(err, ErrStorageIndisponivel) {
				t.Fatalf("erro de upload incorreto: %v", err)
			}

			if _, err := storage.Baixar(
				ctx, caminhoStorageTeste,
			); !errors.Is(err, ErrStorageIndisponivel) {
				t.Fatalf("erro de download incorreto: %v", err)
			}

			if err := storage.Remover(
				ctx, caminhoStorageTeste,
			); !errors.Is(err, ErrStorageIndisponivel) {
				t.Fatalf("erro de remoção incorreto: %v", err)
			}
		})
	}
}

func TestStorageFotosRecusaCaminhosInvalidos(t *testing.T) {
	var chamadas atomic.Int32

	storage := novoStorageHTTPTeste(
		t,
		func(w http.ResponseWriter, r *http.Request) {
			chamadas.Add(1)

			w.WriteHeader(http.StatusOK)
		},
		"sb_secret_chave_ficticia",
	)

	dados := gerarPNGTeste(t, 100)

	ctx := context.Background()

	caminhos := []string{
		"",
		"../foto.png",
		"../../arquivo.png",
		"https://example.org/foto.png",
		"publicacao/foto.exe",
		"/" + caminhoStorageTeste,
		caminhoStorageTeste + "?token=teste",
	}

	for _, caminho := range caminhos {
		if err := storage.Enviar(
			ctx, caminho, dados,
		); !errors.Is(err, ErrFotoInvalida) {
			t.Errorf("caminho de envio aceito: %q", caminho)
		}

		if _, err := storage.Baixar(
			ctx, caminho,
		); !errors.Is(err, ErrFotoInvalida) {
			t.Errorf("caminho de download aceito: %q", caminho)
		}

		if err := storage.Remover(
			ctx, caminho,
		); !errors.Is(err, ErrFotoInvalida) {
			t.Errorf("caminho de remoção aceito: %q", caminho)
		}
	}

	if chamadas.Load() != 0 {
		t.Fatal("caminho inválido originou requisição HTTP")
	}
}

func TestStorageFotosRecusaDownloadsInvalidos(t *testing.T) {
	casos := []struct {
		nome  string
		dados []byte
	}{
		{
			"imagem corrompida",
			[]byte("conteúdo inválido"),
		},
		{
			"arquivo vazio",
			nil,
		},
		{
			"arquivo acima do limite",
			make([]byte, MaxTamanhoFoto+1),
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			storage := novoStorageHTTPTeste(
				t,
				func(w http.ResponseWriter, r *http.Request) {
					w.Header().Set("Content-Type", "image/png")

					_, _ = w.Write(caso.dados)
				},
				"sb_secret_chave_ficticia",
			)

			_, err := storage.Baixar(
				context.Background(),
				caminhoStorageTeste,
			)

			if !errors.Is(err, ErrStorageIndisponivel) {
				t.Fatalf("download inválido aceito: %v", err)
			}
		})
	}
}

func TestStorageFotosBloqueiaRedirecionamentos(t *testing.T) {
	var chamadasDestino atomic.Int32

	destino := httptest.NewTLSServer(
		http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			chamadasDestino.Add(1)

			w.WriteHeader(http.StatusOK)
		}),
	)

	defer destino.Close()

	storage := novoStorageHTTPTeste(
		t,
		func(w http.ResponseWriter, r *http.Request) {
			http.Redirect(
				w, r, destino.URL,
				http.StatusTemporaryRedirect,
			)
		},
		"sb_secret_chave_ficticia",
	)

	dados := gerarPNGTeste(t, 100)

	err := storage.Enviar(
		context.Background(),
		caminhoStorageTeste,
		dados,
	)

	if !errors.Is(err, ErrStorageIndisponivel) {
		t.Fatalf("redirecionamento não rejeitado: %v", err)
	}

	if chamadasDestino.Load() != 0 {
		t.Fatal("requisição encaminhada para outro servidor")
	}
}

func TestStorageFotosRecusaConfiguracoesInvalidas(t *testing.T) {
	casos := []struct {
		nome  string
		url   string
		chave string
	}{
		{"sem HTTPS", "http://example.org", "sb_secret_teste"},
		{"URL vazia", "", "sb_secret_teste"},
		{"chave vazia", "https://example.org", ""},
		{"chave publicável", "https://example.org", "sb_publishable_teste"},
		{"URL com parâmetros", "https://example.org?teste=1", "sb_secret_teste"},
		{"URL com credenciais", "https://user:pass@example.org", "sb_secret_teste"},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			_, err := NovoStorageFotos(
				caso.url,
				caso.chave,
			)

			if err == nil {
				t.Fatal("configuração inválida aceita")
			}
		})
	}
}
