package httpapi

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/usuarios"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Os testes abaixo usam o repositório real. A validação roda antes de qualquer
// acesso ao banco; o pool aponta para um endereço inexistente, então nenhuma
// consulta chega a ser feita.
func roteadorComRepositorioReal(t *testing.T) *gin.Engine {
	t.Helper()

	pool, err := pgxpool.New(context.Background(), "postgres://teste:teste@127.0.0.1:1/teste")
	if err != nil {
		t.Fatalf("pool de teste: %v", err)
	}
	t.Cleanup(pool.Close)

	verificador := &fakeVerifier{identity: auth.Identity{
		UserID: "550e8400-e29b-41d4-a716-446655440001",
		Email:  "pessoa@example.com",
	}}

	router := gin.New()
	RegisterCadastroPerfilRoute(router, verificador, usuarios.NovoRepositorioPostgres(pool), &consultorFalso{})
	return router
}

func TestCadastroRejeitaDadosInvalidosComCampoIdentificado(t *testing.T) {
	casos := []struct {
		nome   string
		trocar string
		por    string
		campo  string
	}{
		{"CPF com dígito verificador errado", `"cpf": "52998224725"`, `"cpf": "52998224726"`, "cpf"},
		{"CPF com todos os dígitos iguais", `"cpf": "52998224725"`, `"cpf": "11111111111"`, "cpf"},
		{"nome completo com uma palavra", `"nome_completo": "Ana Costa"`, `"nome_completo": "Ana"`, "nome_completo"},
		{"telefone com letras", `"telefone": "+5531999998888"`, `"telefone": "+55319999abcd"`, "telefone"},
		{"CEP com 7 dígitos", `"cep": "30140071"`, `"cep": "3014007"`, "endereco.cep"},
		{"UF em minúsculas", `"estado": "MG"`, `"estado": "mg"`, "endereco.estado"},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			corpo := strings.Replace(corpoCPFValidoCadastro, caso.trocar, caso.por, 1)
			if corpo == corpoCPFValidoCadastro {
				t.Fatalf("trecho a trocar não encontrado: %s", caso.trocar)
			}

			requisicao := httptest.NewRequest(http.MethodPost, "/usuarios/perfil", strings.NewReader(corpo))
			requisicao.Header.Set("Authorization", "Bearer access-token")
			resposta := httptest.NewRecorder()
			roteadorComRepositorioReal(t).ServeHTTP(resposta, requisicao)

			if resposta.Code != http.StatusUnprocessableEntity || !containsErrorCode(resposta.Body.String(), "VALIDATION_ERROR") {
				t.Fatalf("status = %d, corpo = %s; esperado 422 VALIDATION_ERROR", resposta.Code, resposta.Body.String())
			}
			if !strings.Contains(resposta.Body.String(), `"`+caso.campo+`":`) {
				t.Fatalf("campo %s não identificado no corpo: %s", caso.campo, resposta.Body.String())
			}
		})
	}
}

func TestCadastroCNPJAlfanumericoValidoPassaDaValidacao(t *testing.T) {
	corpo := `{
	  "tipo_conta": "CNPJ",
	  "razao_social": "Exemplo Comércio Ltda",
	  "nome_fantasia": "Exemplo Comércio",
	  "cnpj": "AB123456000110",
	  "endereco": {"cep": "30130009", "logradouro": "Avenida Afonso Pena", "numero": "500", "bairro": "Centro", "cidade": "Belo Horizonte", "estado": "MG"}
	}`

	requisicao := httptest.NewRequest(http.MethodPost, "/usuarios/perfil", strings.NewReader(corpo))
	requisicao.Header.Set("Authorization", "Bearer access-token")
	resposta := httptest.NewRecorder()
	roteadorComRepositorioReal(t).ServeHTTP(resposta, requisicao)

	// Sem banco, a validação passa e a gravação falha com erro interno. Qualquer
	// outro status indicaria que a validação não passou ou que a rota mudou.
	if resposta.Code != http.StatusInternalServerError || !containsErrorCode(resposta.Body.String(), "INTERNAL_ERROR") {
		t.Fatalf("status = %d, corpo = %s; esperado 500 INTERNAL_ERROR após a validação", resposta.Code, resposta.Body.String())
	}
}
