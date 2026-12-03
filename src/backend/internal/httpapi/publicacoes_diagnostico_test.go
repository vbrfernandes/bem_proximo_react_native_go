package httpapi

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgconn"
)

type servicoPublicacoesDiagnosticoTeste struct {
	err      error
	criada   bool
	chamadas int
}

func (s *servicoPublicacoesDiagnosticoTeste) ListarCategorias(
	_ context.Context,
) ([]publicacoes.Categoria, error) {
	return nil, nil
}

func (s *servicoPublicacoesDiagnosticoTeste) Criar(
	_ context.Context,
	_ string,
	_ []byte,
) (publicacoes.Publicacao, bool, error) {
	s.chamadas++
	return publicacoes.Publicacao{}, s.criada, s.err
}

func TestDiagnosticoCriacaoPublicacoes(t *testing.T) {
	gin.SetMode(gin.TestMode)

	const segredo = "INFORMACAO_SENSIVEL_TESTE"

	casos := []struct {
		nome        string
		erroAuth    error
		erroServico error
		criada      bool
		status      int
		codigo      string
		logs        []string
		chamadas    int
	}{
		{
			nome:     "auth indisponivel",
			erroAuth: auth.ErrAuthUnavailable,
			status:   http.StatusServiceUnavailable,
			codigo:   "SERVICE_UNAVAILABLE",
			logs: []string{
				"[AUTH]",
				"metodo=POST",
				"rota=/publicacoes",
			},
			chamadas: 0,
		},
		{
			nome: "timeout ao iniciar transacao",
			erroServico: fmt.Errorf(
				"iniciar transação: %w",
				context.DeadlineExceeded,
			),
			status: http.StatusInternalServerError,
			codigo: "INTERNAL_ERROR",
			logs: []string{
				"[PUBLICACOES]",
				"etapa=iniciar_transacao",
				"motivo=timeout",
				"sqlstate=-",
			},
			chamadas: 1,
		},
		{
			nome: "erro postgres ao gravar campanha",
			erroServico: fmt.Errorf(
				"gravar CAMPANHA: %w",
				&pgconn.PgError{
					Code:    "23514",
					Message: segredo,
					Detail:  segredo,
				},
			),
			status: http.StatusInternalServerError,
			codigo: "INTERNAL_ERROR",
			logs: []string{
				"[PUBLICACOES]",
				"etapa=gravar_campanha",
				"motivo=postgres_error",
				"sqlstate=23514",
			},
			chamadas: 1,
		},
		{
			nome: "timeout ao confirmar transacao",
			erroServico: fmt.Errorf(
				"confirmar publicação: %w",
				context.DeadlineExceeded,
			),
			status: http.StatusInternalServerError,
			codigo: "INTERNAL_ERROR",
			logs: []string{
				"[PUBLICACOES]",
				"etapa=confirmar_transacao",
				"motivo=timeout",
			},
			chamadas: 1,
		},
		{
			nome:        "erro interno inesperado",
			erroServico: errors.New(segredo),
			status:      http.StatusInternalServerError,
			codigo:      "INTERNAL_ERROR",
			logs: []string{
				"[PUBLICACOES]",
				"etapa=servico_criar",
				"motivo=unexpected_error",
			},
			chamadas: 1,
		},
		{
			nome:        "dados invalidos",
			erroServico: publicacoes.ErrDadosInvalidos,
			status:      http.StatusUnprocessableEntity,
			codigo:      "VALIDATION_ERROR",
			chamadas:    1,
		},
		{
			nome:        "identificador em conflito",
			erroServico: publicacoes.ErrIDEmUso,
			status:      http.StatusConflict,
			codigo:      "PUBLICATION_ID_CONFLICT",
			chamadas:    1,
		},
		{
			nome:     "publicacao criada",
			criada:   true,
			status:   http.StatusCreated,
			chamadas: 1,
		},
		{
			nome:     "reenvio idempotente",
			criada:   false,
			status:   http.StatusOK,
			chamadas: 1,
		},
	}

	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			var registros bytes.Buffer

			saidaOriginal := log.Writer()
			log.SetOutput(&registros)

			t.Cleanup(func() {
				log.SetOutput(saidaOriginal)
			})

			verificador := &fakeVerifier{
				identity: auth.Identity{
					UserID: "550e8400-e29b-41d4-a716-446655440001",
					Email:  "teste@example.org",
				},
				err: caso.erroAuth,
			}

			servico := &servicoPublicacoesDiagnosticoTeste{
				err:    caso.erroServico,
				criada: caso.criada,
			}

			router := NewRouter(testPinger{}, testPinger{})

			RegisterPublicacoesRoutes(
				router,
				verificador,
				servico,
			)

			corpo := `{"tipo":"CAMPANHA","descricao":"` +
				segredo + `"}`

			request := httptest.NewRequest(
				http.MethodPost,
				"/publicacoes",
				strings.NewReader(corpo),
			)

			request.Header.Set(
				"Content-Type",
				"application/json",
			)

			request.Header.Set(
				"Authorization",
				"Bearer "+segredo,
			)

			response := httptest.NewRecorder()

			router.ServeHTTP(response, request)

			if response.Code != caso.status {
				t.Fatalf(
					"esperado HTTP %d; recebido %d: %s",
					caso.status,
					response.Code,
					response.Body.String(),
				)
			}

			if caso.codigo != "" &&
				!containsErrorCode(
					response.Body.String(),
					caso.codigo,
				) {
				t.Fatalf(
					"codigo de erro esperado: %s",
					caso.codigo,
				)
			}

			if servico.chamadas != caso.chamadas {
				t.Fatalf(
					"esperadas %d chamadas ao servico; recebidas %d",
					caso.chamadas,
					servico.chamadas,
				)
			}

			saida := registros.String()

			for _, esperado := range caso.logs {
				if !strings.Contains(saida, esperado) {
					t.Errorf(
						"diagnostico esperado ausente: %s",
						esperado,
					)
				}
			}

			if caso.status != http.StatusInternalServerError &&
				strings.Contains(saida, "[PUBLICACOES]") {
				t.Fatal(
					"log de falha interna indevido",
				)
			}

			if caso.erroAuth == nil &&
				strings.Contains(saida, "[AUTH]") {
				t.Fatal(
					"log de falha de autenticacao indevido",
				)
			}

			if strings.Contains(saida, segredo) ||
				strings.Contains(
					response.Body.String(),
					segredo,
				) {
				t.Fatal(
					"informacao sensivel exposta",
				)
			}
		})
	}
}
