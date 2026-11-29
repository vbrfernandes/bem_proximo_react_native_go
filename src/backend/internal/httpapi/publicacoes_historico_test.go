package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/gin-gonic/gin"
)

type consultaHistorico struct {
	ConsultaPublicacoesProprias
	detalhe publicacoes.DetalheProprio
	err     error
	usuario string
}

func (q *consultaHistorico) DetalharPropria(ctx context.Context, usuario, id string) (publicacoes.DetalheProprio, error) {
	q.usuario = usuario
	return q.detalhe, q.err
}

func TestDetalhePrivadoHistoricoContrato(t *testing.T) {
	gin.SetMode(gin.TestMode)
	status := "ATIVA"
	for _, tt := range []struct {
		nome   string
		err    error
		token  bool
		http   int
		codigo string
	}{
		{nome: "histórico", token: true, http: 200},
		{nome: "sem token", http: 401, codigo: "UNAUTHENTICATED"},
		{nome: "conta inativa", token: true, err: publicacoes.ErrContaInativa, http: 403, codigo: "FORBIDDEN"},
		{nome: "alheio ou ausente", token: true, err: publicacoes.ErrPublicacaoPropriaNaoEncontrada, http: 404, codigo: "PUBLICATION_NOT_FOUND"},
		{nome: "falha do banco", token: true, err: errors.New("segredo do banco"), http: 500, codigo: "INTERNAL_ERROR"},
		{nome: "contexto cancelado", token: true, err: context.Canceled, http: 500, codigo: "INTERNAL_ERROR"},
	} {
		t.Run(tt.nome, func(t *testing.T) {
			q := &consultaHistorico{err: tt.err, detalhe: publicacoes.DetalheProprio{HistoricoParcial: true, Historico: []publicacoes.EventoPublicacao{{ID: "101", Tipo: "CRIACAO", StatusNovo: &status, RegistradoEm: time.Date(2026, 11, 29, 12, 0, 0, 0, time.UTC)}}}}
			router := gin.New()
			RegisterPublicacoesPropriasRoutes(router, &fakeVerifier{identity: auth.Identity{UserID: "dono-token"}}, q)
			req := httptest.NewRequest(http.MethodGet, "/usuarios/me/publicacoes/550e8400-e29b-41d4-a716-446655440001", nil)
			if tt.token {
				req.Header.Set("Authorization", "Bearer token")
			}
			resp := httptest.NewRecorder()
			router.ServeHTTP(resp, req)
			if resp.Code != tt.http {
				t.Fatalf("%d %s", resp.Code, resp.Body.String())
			}
			if tt.codigo != "" && !containsErrorCode(resp.Body.String(), tt.codigo) {
				t.Fatalf("envelope: %s", resp.Body.String())
			}
			if strings.Contains(resp.Body.String(), "segredo do banco") {
				t.Fatal("erro interno exposto")
			}
			if !tt.token && q.usuario != "" {
				t.Fatal("consulta executada sem autenticação")
			}
			if tt.http == 200 {
				var d publicacoes.DetalheProprio
				if err := json.Unmarshal(resp.Body.Bytes(), &d); err != nil {
					t.Fatal(err)
				}
				if q.usuario != "dono-token" || len(d.Historico) != 1 || d.Historico[0].ID != "101" || !d.HistoricoParcial {
					t.Fatalf("contrato: %s", resp.Body.String())
				}
			} else if strings.Contains(resp.Body.String(), `"historico"`) {
				t.Fatal("erro convertido em histórico")
			}
		})
	}
}
