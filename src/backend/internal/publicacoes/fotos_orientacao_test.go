package publicacoes

import (
	"bytes"
	"encoding/binary"
	"image"
	"image/color"
	"image/jpeg"
	"testing"
)

func TestAplicarOrientacao(t *testing.T) {
	original := image.NewGray(image.Rect(0, 0, 3, 2))

	copy(original.Pix, []byte{
		1, 2, 3,
		4, 5, 6,
	})

	casos := []struct {
		orientacao int
		largura    int
		altura     int
		pixels     []byte
	}{
		{1, 3, 2, []byte{1, 2, 3, 4, 5, 6}},
		{2, 3, 2, []byte{3, 2, 1, 6, 5, 4}},
		{3, 3, 2, []byte{6, 5, 4, 3, 2, 1}},
		{4, 3, 2, []byte{4, 5, 6, 1, 2, 3}},
		{5, 2, 3, []byte{1, 4, 2, 5, 3, 6}},
		{6, 2, 3, []byte{4, 1, 5, 2, 6, 3}},
		{7, 2, 3, []byte{6, 3, 5, 2, 4, 1}},
		{8, 2, 3, []byte{3, 6, 2, 5, 1, 4}},
	}

	for _, caso := range casos {
		resultado := aplicarOrientacao(
			original,
			caso.orientacao,
		)

		b := resultado.Bounds()

		if b.Dx() != caso.largura ||
			b.Dy() != caso.altura {
			t.Fatalf(
				"dimensões incorretas: orientação %d",
				caso.orientacao,
			)
		}

		var pixels []byte

		for y := 0; y < b.Dy(); y++ {
			for x := 0; x < b.Dx(); x++ {
				c := color.GrayModel.Convert(
					resultado.At(x, y),
				).(color.Gray)

				pixels = append(pixels, c.Y)
			}
		}

		if !bytes.Equal(pixels, caso.pixels) {
			t.Fatalf(
				"orientação %d: pixels %v, esperado %v",
				caso.orientacao,
				pixels,
				caso.pixels,
			)
		}
	}
}

func TestNormalizarFotoPreservaOrientacaoJPEG(t *testing.T) {
	imagem := image.NewRGBA(image.Rect(0, 0, 30, 20))

	var jpegOriginal bytes.Buffer

	if err := jpeg.Encode(
		&jpegOriginal,
		imagem,
		nil,
	); err != nil {
		t.Fatal(err)
	}

	// EXIF fictício: orientação 6 (90 graus).
	exif := []byte{
		'E', 'x', 'i', 'f', 0, 0,
		'I', 'I', 42, 0,
		8, 0, 0, 0,
		1, 0,
		0x12, 0x01, 3, 0,
		1, 0, 0, 0,
		6, 0, 0, 0,
		0, 0, 0, 0,
	}

	var original bytes.Buffer

	original.Write(jpegOriginal.Bytes()[:2])
	original.Write([]byte{0xff, 0xe1})

	if err := binary.Write(
		&original,
		binary.BigEndian,
		uint16(len(exif)+2),
	); err != nil {
		t.Fatal(err)
	}

	original.Write(exif)
	original.Write(jpegOriginal.Bytes()[2:])

	if orientacaoFoto(
		original.Bytes(),
		"image/jpeg",
	) != 6 {
		t.Fatal("orientação EXIF não identificada")
	}

	processada, _, _, err := NormalizarFoto(
		original.Bytes(),
	)

	if err != nil {
		t.Fatal(err)
	}

	resultado, err := jpeg.Decode(
		bytes.NewReader(processada),
	)

	if err != nil {
		t.Fatal(err)
	}

	if resultado.Bounds().Dx() != 20 ||
		resultado.Bounds().Dy() != 30 {
		t.Fatal("a orientação visual não foi preservada")
	}

	if bytes.Contains(
		processada,
		[]byte("Exif\x00\x00"),
	) {
		t.Fatal("EXIF original preservado indevidamente")
	}
}

func TestOrientacaoEXIFInvalido(t *testing.T) {
	casos := [][]byte{
		nil,
		[]byte("EXIF inválido"),
		{'I', 'I', 42, 0, 255, 255, 255, 255},
		{'M', 'M', 0, 42, 0, 0, 0, 8},
	}

	for _, dados := range casos {
		if orientacaoEXIF(dados) != 1 {
			t.Fatal("orientação inválida aceita")
		}
	}
}
