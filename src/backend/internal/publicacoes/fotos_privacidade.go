package publicacoes

import (
	"bytes"
	"fmt"
	"image"
	"image/jpeg"
	"image/png"
)

// bufferFotoLimitado impede que a imagem reconstruída
// ultrapasse o limite de armazenamento.
type bufferFotoLimitado struct {
	bytes.Buffer
}

func (b *bufferFotoLimitado) Write(p []byte) (int, error) {
	if len(p) > MaxTamanhoFoto-b.Len() {
		return 0, fmt.Errorf(
			"%w: imagem processada ultrapassa 5 MiB",
			ErrFotoInvalida,
		)
	}

	return b.Buffer.Write(p)
}

// NormalizarFoto reconstrói a imagem a partir dos pixels,
// sem preservar EXIF, GPS, XMP ou outros metadados originais.
func NormalizarFoto(
	dados []byte,
) ([]byte, string, string, error) {
	tipoOriginal, _, err := ValidarFoto(dados)

	if err != nil {
		return nil, "", "", err
	}

	imagem, _, err := image.Decode(
		bytes.NewReader(dados),
	)

	if err != nil {
		return nil, "", "", fmt.Errorf(
			"%w: não foi possível processar a imagem",
			ErrFotoInvalida,
		)
	}

	// Corrige a posição dos pixels antes de remover o EXIF.
	imagem = aplicarOrientacao(
		imagem,
		orientacaoFoto(dados, tipoOriginal),
	)

	var destino bufferFotoLimitado

	tipoMime := "image/png"
	extensao := "png"

	switch tipoOriginal {
	case "image/jpeg":
		tipoMime = "image/jpeg"
		extensao = "jpg"

		err = jpeg.Encode(
			&destino,
			imagem,
			&jpeg.Options{
				Quality: 90,
			},
		)

	case "image/png", "image/webp":
		err = png.Encode(
			&destino,
			imagem,
		)

	default:
		return nil, "", "", ErrFotoInvalida
	}

	if err != nil {
		return nil, "", "", fmt.Errorf(
			"%w: não foi possível reconstruir a imagem: %v",
			ErrFotoInvalida,
			err,
		)
	}

	processada := destino.Bytes()

	mimeFinal, extensaoFinal, err :=
		ValidarFoto(processada)

	if err != nil {
		return nil, "", "", err
	}

	if mimeFinal != tipoMime ||
		extensaoFinal != extensao {
		return nil, "", "", ErrFotoInvalida
	}

	return processada, tipoMime, extensao, nil
}
