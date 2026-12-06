package publicacoes

import (
	"bytes"
	"encoding/binary"
	"image"
	"image/color"
)

// Le somente a orientação do EXIF.
// Não copia outros metadados para a imagem final.
func orientacaoEXIF(dados []byte) int {
	dados = bytes.TrimPrefix(
		dados,
		[]byte("Exif\x00\x00"),
	)

	if len(dados) < 8 {
		return 1
	}

	var ordem binary.ByteOrder

	switch string(dados[:2]) {
	case "II":
		ordem = binary.LittleEndian
	case "MM":
		ordem = binary.BigEndian
	default:
		return 1
	}

	if ordem.Uint16(dados[2:4]) != 42 {
		return 1
	}

	offset := uint64(ordem.Uint32(dados[4:8]))

	if offset < 8 || offset+2 > uint64(len(dados)) {
		return 1
	}

	quantidade := uint64(
		ordem.Uint16(dados[offset : offset+2]),
	)

	inicio := offset + 2

	if inicio+quantidade*12 > uint64(len(dados)) {
		return 1
	}

	for i := uint64(0); i < quantidade; i++ {
		posicao := inicio + i*12
		campo := dados[posicao : posicao+12]

		if ordem.Uint16(campo[:2]) != 0x0112 {
			continue
		}

		if ordem.Uint16(campo[2:4]) != 3 ||
			ordem.Uint32(campo[4:8]) != 1 {
			return 1
		}

		valor := int(ordem.Uint16(campo[8:10]))

		if valor >= 1 && valor <= 8 {
			return valor
		}

		return 1
	}

	return 1
}

func orientacaoFoto(dados []byte, mime string) int {
	switch mime {
	case "image/jpeg":
		if len(dados) < 2 ||
			dados[0] != 0xff ||
			dados[1] != 0xd8 {
			return 1
		}

		for i := 2; i < len(dados); {
			if dados[i] != 0xff {
				return 1
			}

			for i < len(dados) && dados[i] == 0xff {
				i++
			}

			if i >= len(dados) {
				return 1
			}

			marcador := dados[i]
			i++

			if marcador == 0xda || marcador == 0xd9 {
				break
			}

			if marcador == 0x01 ||
				(marcador >= 0xd0 && marcador <= 0xd7) {
				continue
			}

			if i+2 > len(dados) {
				return 1
			}

			tamanho := int(
				binary.BigEndian.Uint16(dados[i : i+2]),
			)

			if tamanho < 2 || tamanho > len(dados)-i {
				return 1
			}

			segmento := dados[i+2 : i+tamanho]

			if marcador == 0xe1 &&
				bytes.HasPrefix(
					segmento,
					[]byte("Exif\x00\x00"),
				) {
				return orientacaoEXIF(segmento)
			}

			i += tamanho
		}

	case "image/png":
		for i := 8; i+12 <= len(dados); {
			tamanho := uint64(
				binary.BigEndian.Uint32(dados[i : i+4]),
			)

			if tamanho > uint64(len(dados)-i-12) {
				return 1
			}

			fim := i + 8 + int(tamanho)

			if string(dados[i+4:i+8]) == "eXIf" {
				return orientacaoEXIF(dados[i+8 : fim])
			}

			if string(dados[i+4:i+8]) == "IEND" {
				break
			}

			i = fim + 4
		}

	case "image/webp":
		if len(dados) < 12 ||
			string(dados[:4]) != "RIFF" ||
			string(dados[8:12]) != "WEBP" {
			return 1
		}

		limite := uint64(
			binary.LittleEndian.Uint32(dados[4:8]),
		) + 8

		if limite < 12 || limite > uint64(len(dados)) {
			return 1
		}

		for i := 12; i+8 <= int(limite); {
			tamanho := uint64(
				binary.LittleEndian.Uint32(dados[i+4 : i+8]),
			)

			if tamanho > limite-uint64(i+8) {
				return 1
			}

			fim := i + 8 + int(tamanho)

			if string(dados[i:i+4]) == "EXIF" {
				return orientacaoEXIF(dados[i+8 : fim])
			}

			i = fim + int(tamanho%2)
		}
	}

	return 1
}

// imagemOrientada apresenta os pixels na orientação
// correta, sem alocar uma segunda imagem completa.
type imagemOrientada struct {
	original   image.Image
	orientacao int
}

func (i imagemOrientada) ColorModel() color.Model {
	return i.original.ColorModel()
}

func (i imagemOrientada) Bounds() image.Rectangle {
	b := i.original.Bounds()

	if i.orientacao >= 5 {
		return image.Rect(0, 0, b.Dy(), b.Dx())
	}

	return image.Rect(0, 0, b.Dx(), b.Dy())
}

func (i imagemOrientada) At(x, y int) color.Color {
	b := i.original.Bounds()

	w := b.Dx()
	h := b.Dy()

	var sx, sy int

	switch i.orientacao {
	case 2:
		sx, sy = w-1-x, y
	case 3:
		sx, sy = w-1-x, h-1-y
	case 4:
		sx, sy = x, h-1-y
	case 5:
		sx, sy = y, x
	case 6:
		sx, sy = y, h-1-x
	case 7:
		sx, sy = w-1-y, h-1-x
	case 8:
		sx, sy = w-1-y, x
	default:
		sx, sy = x, y
	}

	return i.original.At(
		b.Min.X+sx,
		b.Min.Y+sy,
	)
}

func aplicarOrientacao(
	imagem image.Image,
	orientacao int,
) image.Image {
	if orientacao < 2 || orientacao > 8 {
		return imagem
	}

	return imagemOrientada{
		original:   imagem,
		orientacao: orientacao,
	}
}
