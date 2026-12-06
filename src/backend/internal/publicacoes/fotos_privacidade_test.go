package publicacoes

import (
	"bytes"
	"encoding/base64"
	"encoding/binary"
	"hash/crc32"
	"image"
	"image/color"
	"image/jpeg"
	"image/png"
	"testing"
)

// Adiciona um campo textual válido a um PNG.
// Utiliza somente dados fictícios.
func pngComMetadados(
	dados []byte,
	texto string,
) []byte {
	conteudo := []byte("Comentario\x00" + texto)

	var chunk bytes.Buffer

	binary.Write(
		&chunk,
		binary.BigEndian,
		uint32(len(conteudo)),
	)

	chunk.WriteString("tEXt")
	chunk.Write(conteudo)

	crc := crc32.ChecksumIEEE(
		append([]byte("tEXt"), conteudo...),
	)

	binary.Write(
		&chunk,
		binary.BigEndian,
		crc,
	)

	// Insere antes do chunk IEND do PNG gerado.
	posicao := len(dados) - 12

	resultado := bytes.Clone(
		dados[:posicao],
	)

	resultado = append(
		resultado,
		chunk.Bytes()...,
	)

	return append(
		resultado,
		dados[posicao:]...,
	)
}

func TestNormalizarFotoRemoveMetadadosPNG(
	t *testing.T,
) {
	marcador := "LOCALIZACAO_FICTICIA_TESTE"

	original := pngComMetadados(
		gerarPNGTeste(t, 100),
		marcador,
	)

	if !bytes.Contains(
		original,
		[]byte(marcador),
	) {
		t.Fatal("metadado de teste ausente")
	}

	processada, mime, extensao, err :=
		NormalizarFoto(original)

	if err != nil {
		t.Fatal(err)
	}

	if mime != "image/png" ||
		extensao != "png" {
		t.Fatal("formato final incorreto")
	}

	if bytes.Contains(
		processada,
		[]byte(marcador),
	) {
		t.Fatal("metadado pessoal preservado")
	}

	antes, err := png.Decode(
		bytes.NewReader(original),
	)

	if err != nil {
		t.Fatal(err)
	}

	depois, err := png.Decode(
		bytes.NewReader(processada),
	)

	if err != nil {
		t.Fatal(err)
	}

	if antes.Bounds() != depois.Bounds() {
		t.Fatal("dimensões alteradas")
	}

	if antes.At(0, 0) != depois.At(0, 0) {
		t.Fatal("pixel original alterado")
	}
}

func TestNormalizarFotoRemoveComentarioJPEG(
	t *testing.T,
) {
	imagem := image.NewRGBA(
		image.Rect(0, 0, 2, 2),
	)

	imagem.Set(
		0,
		0,
		color.RGBA{
			R: 150,
			A: 255,
		},
	)

	var buffer bytes.Buffer

	if err := jpeg.Encode(
		&buffer,
		imagem,
		nil,
	); err != nil {
		t.Fatal(err)
	}

	marcador := []byte(
		"METADADO_PRIVADO_FICTICIO",
	)

	var original bytes.Buffer

	original.Write(
		buffer.Bytes()[:2],
	)

	// Segmento COM do JPEG.
	original.Write(
		[]byte{0xFF, 0xFE},
	)

	binary.Write(
		&original,
		binary.BigEndian,
		uint16(len(marcador)+2),
	)

	original.Write(marcador)

	original.Write(
		buffer.Bytes()[2:],
	)

	processada, mime, extensao, err :=
		NormalizarFoto(original.Bytes())

	if err != nil {
		t.Fatal(err)
	}

	if mime != "image/jpeg" ||
		extensao != "jpg" {
		t.Fatal("formato final incorreto")
	}

	if bytes.Contains(processada, marcador) {
		t.Fatal("comentário privado preservado")
	}
}

func TestNormalizarFotoWebPParaPNG(
	t *testing.T,
) {
	original, err :=
		base64.StdEncoding.DecodeString(
			"UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAdQmZKVov+BiOh/AAA=",
		)

	if err != nil {
		t.Fatal(err)
	}

	processada, mime, extensao, err :=
		NormalizarFoto(original)

	if err != nil {
		t.Fatal(err)
	}

	if mime != "image/png" ||
		extensao != "png" {
		t.Fatal("WebP não convertido para PNG")
	}

	if _, err := png.Decode(
		bytes.NewReader(processada),
	); err != nil {
		t.Fatal("PNG reconstruído inválido")
	}
}

func TestNormalizarFotoRemoveDadosAnexados(
	t *testing.T,
) {
	marcador := []byte(
		"DADOS_PRIVADOS_ANEXADOS",
	)

	original := append(
		bytes.Clone(gerarPNGTeste(t, 100)),
		marcador...,
	)

	processada, _, _, err :=
		NormalizarFoto(original)

	if err != nil {
		t.Fatal(err)
	}

	if bytes.Contains(processada, marcador) {
		t.Fatal("dados anexados preservados")
	}
}

func TestNormalizarFotoRecusaArquivoInvalido(
	t *testing.T,
) {
	if _, _, _, err := NormalizarFoto(
		[]byte("arquivo inválido"),
	); err == nil {
		t.Fatal("arquivo inválido aceito")
	}
}

func TestBufferFotoRespeitaLimite(
	t *testing.T,
) {
	var buffer bufferFotoLimitado

	if _, err := buffer.Write(
		make([]byte, MaxTamanhoFoto),
	); err != nil {
		t.Fatal(err)
	}

	if _, err := buffer.Write(
		[]byte{1},
	); err == nil {
		t.Fatal("limite de tamanho ultrapassado")
	}
}
