package publicacoes

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"

	_ "golang.org/x/image/webp"
)

const (
	BucketFotosPublicacoes = "publicacoes-fotos"
	MaxFotosPublicacao     = 5
	MaxTamanhoFoto         = 5 * 1024 * 1024
	MaxDimensaoFoto        = 4096
	MaxPixelsFoto          = 12 * 1024 * 1024
)

var (
	ErrFotoInvalida        = errors.New("foto inválida")
	ErrStorageIndisponivel = errors.New(
		"armazenamento de fotos indisponível",
	)

	padraoCaminhoFoto = regexp.MustCompile(
		`^[a-f0-9-]{36}/[a-f0-9-]{36}\.(jpg|png|webp)$`,
	)
)

type StorageFotos struct {
	bucket    string
	baseURL   string
	secretKey string
	client    *http.Client
}

// NovoStorageFotos configura o acesso privado ao Supabase Storage.
func NovoStorageFotos(
	rawURL string,
	secretKey string,
) (*StorageFotos, error) {
	return novoStorageBucket(rawURL, secretKey, BucketFotosPublicacoes)
}

func NovoStoragePerfil(rawURL, secretKey string) (*StorageFotos, error) {
	return novoStorageBucket(rawURL, secretKey, "fotos-perfil")
}

func novoStorageBucket(rawURL, secretKey, bucket string) (*StorageFotos, error) {
	endereco, err := url.Parse(strings.TrimSpace(rawURL))

	if err != nil ||
		endereco.Scheme != "https" ||
		endereco.Hostname() == "" ||
		endereco.User != nil ||
		endereco.RawQuery != "" ||
		endereco.Fragment != "" ||
		(endereco.Path != "" && endereco.Path != "/") {
		return nil, errors.New(
			"SUPABASE_URL deve ser uma URL HTTPS válida",
		)
	}

	secretKey = strings.TrimSpace(secretKey)

	if secretKey == "" {
		return nil, errors.New(
			"SUPABASE_SECRET_KEY deve estar configurada",
		)
	}

	if strings.HasPrefix(secretKey, "sb_publishable_") {
		return nil, errors.New(
			"SUPABASE_SECRET_KEY não pode ser uma chave publicável",
		)
	}

	return &StorageFotos{
		bucket: bucket,
		baseURL: strings.TrimRight(
			endereco.String(),
			"/",
		) + "/storage/v1/object/" + bucket,
		secretKey: secretKey,
		client: &http.Client{
			Timeout: 30 * time.Second,
			CheckRedirect: func(
				_ *http.Request,
				_ []*http.Request,
			) error {
				return http.ErrUseLastResponse
			},
		},
	}, nil
}

// ValidarFoto verifica tamanho, formato, dimensões
// e capacidade de decodificação da imagem.
func ValidarFoto(dados []byte) (string, string, error) {
	if len(dados) == 0 || len(dados) > MaxTamanhoFoto {
		return "", "", fmt.Errorf(
			"%w: tamanho máximo de 5 MiB",
			ErrFotoInvalida,
		)
	}

	tipoMime := http.DetectContentType(dados)

	var extensao string
	var formatoEsperado string

	switch tipoMime {
	case "image/jpeg":
		extensao = "jpg"
		formatoEsperado = "jpeg"

	case "image/png":
		extensao = "png"
		formatoEsperado = "png"

	case "image/webp":
		extensao = "webp"
		formatoEsperado = "webp"

	default:
		return "", "", fmt.Errorf(
			"%w: formato não permitido",
			ErrFotoInvalida,
		)
	}

	// Confere dimensões antes de decodificar os pixels.
	configuracao, formato, err := image.DecodeConfig(
		bytes.NewReader(dados),
	)

	if err != nil || formato != formatoEsperado {
		return "", "", fmt.Errorf(
			"%w: cabeçalho de imagem inválido",
			ErrFotoInvalida,
		)
	}

	largura := configuracao.Width
	altura := configuracao.Height

	if largura <= 0 ||
		altura <= 0 ||
		largura > MaxDimensaoFoto ||
		altura > MaxDimensaoFoto ||
		int64(largura)*int64(altura) > int64(MaxPixelsFoto) {
		return "", "", fmt.Errorf(
			"%w: dimensões da imagem acima do limite",
			ErrFotoInvalida,
		)
	}

	// Decodifica a imagem para detectar corrupção
	// que não seria identificada apenas pelo cabeçalho.
	imagem, formatoDecodificado, err := image.Decode(
		bytes.NewReader(dados),
	)

	if err != nil ||
		imagem == nil ||
		formatoDecodificado != formatoEsperado {
		return "", "", fmt.Errorf(
			"%w: imagem corrompida ou incompatível",
			ErrFotoInvalida,
		)
	}

	dimensoes := imagem.Bounds()

	if dimensoes.Dx() != largura ||
		dimensoes.Dy() != altura {
		return "", "", fmt.Errorf(
			"%w: dimensões inconsistentes",
			ErrFotoInvalida,
		)
	}

	return tipoMime, extensao, nil
}

func (s *StorageFotos) autenticar(request *http.Request) {
	request.Header.Set("apikey", s.secretKey)

	// Compatibilidade com a chave service_role legada.
	if !strings.HasPrefix(s.secretKey, "sb_secret_") {
		request.Header.Set(
			"Authorization",
			"Bearer "+s.secretKey,
		)
	}
}

// Enviar armazena uma nova imagem sem sobrescrever outra existente.
// A autorização do proprietário será feita na camada de serviço.
func (s *StorageFotos) Enviar(
	ctx context.Context,
	caminho string,
	dados []byte,
) error {
	tipoMime, extensao, err := ValidarFoto(dados)

	if err != nil {
		return err
	}

	if !padraoCaminhoFoto.MatchString(caminho) ||
		!strings.HasSuffix(caminho, "."+extensao) {
		return fmt.Errorf(
			"%w: caminho de armazenamento inválido",
			ErrFotoInvalida,
		)
	}

	request, err := http.NewRequestWithContext(
		ctx,
		http.MethodPost,
		s.baseURL+"/"+caminho,
		bytes.NewReader(dados),
	)

	if err != nil {
		return ErrStorageIndisponivel
	}

	s.autenticar(request)

	request.Header.Set("Content-Type", tipoMime)
	request.Header.Set("x-upsert", "false")

	response, err := s.client.Do(request)

	if err != nil {
		return ErrStorageIndisponivel
	}

	defer response.Body.Close()

	if response.StatusCode < 200 ||
		response.StatusCode >= 300 {
		return fmt.Errorf(
			"%w: HTTP %d",
			ErrStorageIndisponivel,
			response.StatusCode,
		)
	}

	return nil
}

// Remover exclui o arquivo pela API do Storage.
func (s *StorageFotos) Remover(
	ctx context.Context,
	caminho string,
) error {
	if !padraoCaminhoFoto.MatchString(caminho) {
		return fmt.Errorf(
			"%w: caminho de armazenamento inválido",
			ErrFotoInvalida,
		)
	}

	payload, err := json.Marshal(struct {
		Prefixes []string `json:"prefixes"`
	}{
		Prefixes: []string{caminho},
	})

	if err != nil {
		return ErrStorageIndisponivel
	}

	request, err := http.NewRequestWithContext(
		ctx,
		http.MethodDelete,
		s.baseURL,
		bytes.NewReader(payload),
	)

	if err != nil {
		return ErrStorageIndisponivel
	}

	s.autenticar(request)

	request.Header.Set(
		"Content-Type",
		"application/json",
	)

	response, err := s.client.Do(request)

	if err != nil {
		return ErrStorageIndisponivel
	}

	defer response.Body.Close()

	if response.StatusCode < 200 ||
		response.StatusCode >= 300 {
		return fmt.Errorf(
			"%w: HTTP %d",
			ErrStorageIndisponivel,
			response.StatusCode,
		)
	}

	return nil
}

// Baixar recupera uma imagem do bucket privado.
// A autorização deve ser realizada pela camada de serviço.
func (s *StorageFotos) Baixar(
	ctx context.Context,
	caminho string,
) ([]byte, error) {
	if !padraoCaminhoFoto.MatchString(caminho) {
		return nil, ErrFotoInvalida
	}

	baseAutenticada := strings.TrimSuffix(
		s.baseURL,
		"/"+s.bucket,
	) + "/authenticated/" + s.bucket

	request, err := http.NewRequestWithContext(
		ctx,
		http.MethodGet,
		baseAutenticada+"/"+caminho,
		nil,
	)

	if err != nil {
		return nil, ErrStorageIndisponivel
	}

	s.autenticar(request)

	response, err := s.client.Do(request)

	if err != nil {
		return nil, ErrStorageIndisponivel
	}

	defer response.Body.Close()

	if response.StatusCode != http.StatusOK {
		return nil, fmt.Errorf(
			"%w: HTTP %d",
			ErrStorageIndisponivel,
			response.StatusCode,
		)
	}

	dados, err := io.ReadAll(
		io.LimitReader(
			response.Body,
			int64(MaxTamanhoFoto)+1,
		),
	)

	if err != nil {
		return nil, ErrStorageIndisponivel
	}

	_, extensao, err := ValidarFoto(dados)

	if err != nil ||
		!strings.HasSuffix(caminho, "."+extensao) {
		return nil, ErrStorageIndisponivel
	}

	return dados, nil
}
