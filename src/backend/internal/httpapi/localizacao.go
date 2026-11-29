package httpapi

import (
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"net/http"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/auth"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type preferenciasLocalizacao struct {
	UsarLocalizacao bool `json:"usar_localizacao"`
	AparecerMapa    bool `json:"aparecer_mapa"`
}

// A identidade vem do token. Não se aceitam coordenadas ou IDs no corpo.
func RegisterLocalizacaoRoutes(router *gin.Engine, verifier auth.Verifier, pool *pgxpool.Pool) {
	group := ProtectedRoutes(router, Authenticate(verifier))
	handler := func(c *gin.Context) {
		id, ok := usuarioDaRequisicao(c)
		if !ok {
			return
		}
		c.Header("Cache-Control", "no-store")
		var p preferenciasLocalizacao
		var err error
		if c.Request.Method == http.MethodPatch {
			raw, ok := lerCorpoJSON(c)
			if !ok {
				return
			}
			var input struct {
				Usar *bool `json:"usar_localizacao"`
				Mapa *bool `json:"aparecer_mapa"`
			}
			dec := json.NewDecoder(bytes.NewReader(raw))
			dec.DisallowUnknownFields()
			var campos map[string]json.RawMessage
			if dec.Decode(&input) != nil || dec.Decode(new(any)) != io.EOF || json.Unmarshal(raw, &campos) != nil || (input.Usar == nil && input.Mapa == nil) || string(campos["usar_localizacao"]) == "null" || string(campos["aparecer_mapa"]) == "null" {
				WriteError(c, 422, "VALIDATION_ERROR", "Informe ao menos uma preferência booleana explícita.", nil)
				return
			}
			err = pool.QueryRow(c.Request.Context(), `INSERT INTO public.preferencia_localizacao(usuario_id,usar_localizacao,aparecer_mapa)
    SELECT id,COALESCE($2::boolean,false),COALESCE($3::boolean,false) FROM public.usuario WHERE id=$1::uuid AND status='ATIVA'
    ON CONFLICT(usuario_id) DO UPDATE SET usar_localizacao=COALESCE($2::boolean,public.preferencia_localizacao.usar_localizacao),aparecer_mapa=COALESCE($3::boolean,public.preferencia_localizacao.aparecer_mapa),atualizado_em=now()
    RETURNING usar_localizacao,aparecer_mapa`, id, input.Usar, input.Mapa).Scan(&p.UsarLocalizacao, &p.AparecerMapa)
		} else {
			err = pool.QueryRow(c.Request.Context(), `SELECT COALESCE(p.usar_localizacao,false),COALESCE(p.aparecer_mapa,false)
    FROM public.usuario u LEFT JOIN public.preferencia_localizacao p ON p.usuario_id=u.id WHERE u.id=$1::uuid AND u.status='ATIVA'`, id).Scan(&p.UsarLocalizacao, &p.AparecerMapa)
		}
		if errors.Is(err, pgx.ErrNoRows) {
			WriteError(c, 403, "FORBIDDEN", "Conta indisponível.", nil)
			return
		}
		if err != nil {
			WriteError(c, 500, "INTERNAL_ERROR", "Não foi possível acessar suas preferências.", nil)
			return
		}
		c.JSON(http.StatusOK, p)
	}
	group.GET("/usuarios/me/localizacao", handler)
	group.PATCH("/usuarios/me/localizacao", handler)
}
