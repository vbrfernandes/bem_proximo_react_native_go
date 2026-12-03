package httpapi

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/oportunidades"
	"github.com/gin-gonic/gin"
)

type consultorCancelamentoTeste struct {
	cancelar context.CancelFunc
	err      error
}

func (f consultorCancelamentoTeste) falha() error {
	if f.cancelar != nil {
		f.cancelar()
	}

	return f.err
}

func (f consultorCancelamentoTeste) Listar(
	_ context.Context,
	_ oportunidades.Filtros,
) (oportunidades.Pagina, error) {
	return oportunidades.Pagina{}, f.falha()
}

func (f consultorCancelamentoTeste) Detalhar(
	_ context.Context,
	_, _ string,
) (oportunidades.Oportunidade, error) {
	return oportunidades.Oportunidade{}, f.falha()
}

func (f consultorCancelamentoTeste) ConsultarPerfilInstitucional(
	_ context.Context,
	_ string,
) (oportunidades.PerfilInstitucional, error) {
	return oportunidades.PerfilInstitucional{}, f.falha()
}

func TestConsultasCanceladasHTTP(t *testing.T) {
	gin.SetMode(gin.TestMode)

	const id = "550e8400-e29b-41d4-a716-446655440001"

	rotas := []string{
		"/oportunidades?tipo=campanha",
		"/oportunidades/oferta/" + id,
		"/instituicoes/" + id,
	}

	casos := []struct {
		nome     string
		cancelar bool
		err      error
		status   int
	}{
		{
			nome:     "requisicao cancelada",
			cancelar: true,
			err: fmt.Errorf(
				"consulta interrompida: %w",
				context.Canceled,
			),
			status: 499,
		},
		{
			nome:   "contexto da requisicao ativo",
			err:    context.Canceled,
			status: http.StatusInternalServerError,
		},
		{
			nome:   "erro interno real",
			err:    errors.New("falha inesperada"),
			status: http.StatusInternalServerError,
		},
		{
			nome:   "timeout",
			err:    context.DeadlineExceeded,
			status: http.StatusInternalServerError,
		},
		{
			nome:   "consulta normal",
			status: http.StatusOK,
		},
	}

	for _, rota := range rotas {
		for _, caso := range casos {
			t.Run(rota+"/"+caso.nome, func(t *testing.T) {
				ctx, cancelar := context.WithCancel(
					context.Background(),
				)

				defer cancelar()

				consulta := consultorCancelamentoTeste{
					err: caso.err,
				}

				if caso.cancelar {
					consulta.cancelar = cancelar
				}

				verifier := &fakeVerifier{
					identity: auth.Identity{
						UserID: id,
						Email:  "teste@example.org",
					},
				}

				router := NewRouter(
					testPinger{},
					testPinger{},
				)

				RegisterOportunidadesRoutes(
					router,
					verifier,
					consulta,
				)

				RegisterPerfilInstitucionalRoute(
					router,
					verifier,
					consulta,
				)

				request := httptest.NewRequest(
					http.MethodGet,
					rota,
					nil,
				).WithContext(ctx)

				request.Header.Set(
					"Authorization",
					"Bearer token-teste",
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

				if caso.status == 499 &&
					response.Body.Len() != 0 {
					t.Fatal(
						"cancelamento nao deveria retornar corpo",
					)
				}
			})
		}
	}
}

func TestAuthenticateCancelamentoHTTP(t *testing.T) {
	gin.SetMode(gin.TestMode)

	ctx, cancelar := context.WithCancel(
		context.Background(),
	)

	defer cancelar()

	verifier := &fakeVerifier{
		err: context.Canceled,
	}

	router := NewRouter(
		testPinger{},
		testPinger{},
	)

	rotaExecutada := false

	ProtectedRoutes(
		router,
		Authenticate(verifier),
	).GET("/teste", func(c *gin.Context) {
		rotaExecutada = true
		c.Status(http.StatusOK)
	})

	request := httptest.NewRequest(
		http.MethodGet,
		"/teste",
		nil,
	).WithContext(ctx)

	request.Header.Set(
		"Authorization",
		"Bearer token-teste",
	)

	cancelar()

	response := httptest.NewRecorder()

	router.ServeHTTP(response, request)

	if response.Code != 499 {
		t.Fatalf(
			"esperado HTTP 499; recebido %d",
			response.Code,
		)
	}

	if rotaExecutada {
		t.Fatal(
			"rota protegida executada apos cancelamento",
		)
	}

	if response.Body.Len() != 0 {
		t.Fatal(
			"cancelamento nao deveria retornar corpo",
		)
	}
}
