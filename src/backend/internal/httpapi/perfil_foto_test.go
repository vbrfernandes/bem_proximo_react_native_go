package httpapi

import (
	"bytes"
	"github.com/gin-gonic/gin"
	"image"
	"image/png"
	"mime/multipart"
	"net/http/httptest"
	"net/textproto"
	"strings"
	"testing"
)

func TestEntradaFotoPerfil(t *testing.T) {
	var imagem bytes.Buffer
	if err := png.Encode(&imagem, image.NewRGBA(image.Rect(0, 0, 4, 4))); err != nil {
		t.Fatal(err)
	}
	var larga bytes.Buffer
	if err := png.Encode(&larga, image.NewRGBA(image.Rect(0, 0, 4097, 1))); err != nil {
		t.Fatal(err)
	}
	for _, caso := range []struct {
		nome, tipo string
		dados      []byte
		status     int
	}{
		{"png", "image/png", imagem.Bytes(), 0},
		{"mime divergente", "image/jpeg", imagem.Bytes(), 415},
		{"heic", "image/heic", []byte("ftypheic"), 415},
		{"corrompida", "image/png", imagem.Bytes()[:24], 422},
		{"dimensao", "image/png", larga.Bytes(), 422},
		{"tamanho", "image/png", make([]byte, 5242881), 413},
	} {
		t.Run(caso.nome, func(t *testing.T) {
			var corpo bytes.Buffer
			m := multipart.NewWriter(&corpo)
			h := textproto.MIMEHeader{}
			h.Set("Content-Disposition", `form-data; name="foto"; filename="foto.png"`)
			h.Set("Content-Type", caso.tipo)
			p, e := m.CreatePart(h)
			if e != nil {
				t.Fatal(e)
			}
			if _, e = p.Write(caso.dados); e != nil {
				t.Fatal(e)
			}
			if e = m.Close(); e != nil {
				t.Fatal(e)
			}
			c, _ := gin.CreateTestContext(httptest.NewRecorder())
			c.Request = httptest.NewRequest("PUT", "/usuarios/me/foto", &corpo)
			c.Request.Header.Set("Content-Type", m.FormDataContentType())
			_, _, status := lerFotoPerfil(c)
			if status != caso.status {
				t.Fatalf("status %d", status)
			}
		})
	}
}
func TestFotoPerfilProtegida(t *testing.T) {
	r := gin.New()
	RegisterPerfilFotoRoutes(r, verificadorPerfilFake{}, nil)
	for _, metodo := range []string{"GET", "PUT", "DELETE"} {
		for _, autorizado := range []bool{false, true} {
			req := httptest.NewRequest(metodo, "/usuarios/me/foto?usuario_id=outro", strings.NewReader(""))
			esperado := 401
			if autorizado {
				req.Header.Set("Authorization", "Bearer token")
				esperado = 422
			}
			resp := httptest.NewRecorder()
			r.ServeHTTP(resp, req)
			if resp.Code != esperado {
				t.Fatalf("%s: HTTP %d", metodo, resp.Code)
			}
		}
	}
}
