package publicacoes

import (
	"bytes"
	"encoding/base64"
	"errors"
	"image"
	"image/color"
	"image/jpeg"
	"image/png"
	"testing"
)

func TestValidarFotoFormatosPermitidos(t *testing.T) {
	img := image.NewRGBA(image.Rect(0, 0, 2, 2))

	img.Set(0, 0, color.RGBA{
		R: 100,
		G: 50,
		B: 20,
		A: 255,
	})

	var arquivoPNG bytes.Buffer
	var arquivoJPEG bytes.Buffer

	if err := png.Encode(&arquivoPNG, img); err != nil {
		t.Fatal(err)
	}

	if err := jpeg.Encode(
		&arquivoJPEG,
		img,
		&jpeg.Options{Quality: 85},
	); err != nil {
		t.Fatal(err)
	}

	// Imagem WebP válida de 2x2 pixels.
	arquivoWebP, err := base64.StdEncoding.DecodeString(
		"UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAdQmZKVov+BiOh/AAA=",
	)

	if err != nil {
		t.Fatal(err)
	}

	casos := []struct {
		nome     string
		dados    []byte
		mime     string
		extensao string
	}{
		{
			"PNG",
			arquivoPNG.Bytes(),
			"image/png",
			"png",
		},
		{
			"JPEG",
			arquivoJPEG.Bytes(),
			"image/jpeg",
			"jpg",
		},
		{
			"WebP",
			arquivoWebP,
			"image/webp",
			"webp",
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			mime, extensao, err := ValidarFoto(
				caso.dados,
			)

			if err != nil {
				t.Fatalf(
					"imagem válida recusada: %v",
					err,
				)
			}

			if mime != caso.mime ||
				extensao != caso.extensao {
				t.Fatalf(
					"formato incorreto: %s %s",
					mime,
					extensao,
				)
			}
		})
	}
}

func TestValidarFotoRecusaArquivosInvalidos(t *testing.T) {
	pngValido := gerarPNGTeste(t, 100)

	casos := []struct {
		nome  string
		dados []byte
	}{
		{
			"vazio",
			nil,
		},
		{
			"acima do tamanho permitido",
			make([]byte, MaxTamanhoFoto+1),
		},
		{
			"arquivo de texto",
			[]byte("Este arquivo não é uma imagem."),
		},
		{
			"HTML",
			[]byte("<html>Arquivo inválido</html>"),
		},
		{
			"SVG",
			[]byte(`<svg xmlns="http://www.w3.org/2000/svg"></svg>`),
		},
		{
			"assinatura PNG sem imagem",
			[]byte{
				0x89, 0x50, 0x4E, 0x47,
				0x0D, 0x0A, 0x1A, 0x0A,
			},
		},
		{
			"PNG truncado",
			pngValido[:len(pngValido)/2],
		},
		{
			"JPEG inválido",
			[]byte{0xFF, 0xD8, 0xFF, 0x00},
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			_, _, err := ValidarFoto(caso.dados)

			if !errors.Is(err, ErrFotoInvalida) {
				t.Fatalf(
					"arquivo inválido aceito: %v",
					err,
				)
			}
		})
	}
}

func TestValidarFotoRecusaDimensoesExcessivas(t *testing.T) {
	casos := []struct {
		nome    string
		largura int
		altura  int
	}{
		{
			"largura acima do limite",
			MaxDimensaoFoto + 1,
			1,
		},
		{
			"altura acima do limite",
			1,
			MaxDimensaoFoto + 1,
		},
		{
			"quantidade de pixels acima do limite",
			MaxDimensaoFoto,
			MaxDimensaoFoto,
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			img := image.NewGray(
				image.Rect(
					0,
					0,
					caso.largura,
					caso.altura,
				),
			)

			var buffer bytes.Buffer

			if err := png.Encode(
				&buffer,
				img,
			); err != nil {
				t.Fatal(err)
			}

			_, _, err := ValidarFoto(buffer.Bytes())

			if !errors.Is(err, ErrFotoInvalida) {
				t.Fatalf(
					"dimensões inválidas aceitas: %v",
					err,
				)
			}
		})
	}
}
