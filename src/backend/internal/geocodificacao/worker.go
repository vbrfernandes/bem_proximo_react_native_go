// Package geocodificacao resolve endereços no backend através do Geoapify ou de um gateway
// configurado pelo operador. Não há envio a terceiros sem configuração explícita.
package geocodificacao

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"log"
	"math"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Endereco struct {
	CEP        string `json:"cep"`
	Logradouro string `json:"logradouro"`
	Numero     string `json:"numero"`
	Bairro     string `json:"bairro"`
	Cidade     string `json:"cidade"`
	Estado     string `json:"estado"`
	Pais       string `json:"pais"`
}
type Ponto struct {
	Latitude  *float64 `json:"latitude"`
	Longitude *float64 `json:"longitude"`
}
type Cliente struct {
	URL, Token   string
	HTTP         *http.Client
	geoapify     bool
	limiteDiario int
}

func NovoCliente(endpoint, token string) (*Cliente, error) {
	if endpoint == "" {
		return nil, nil
	}
	u, err := url.Parse(endpoint)
	if err != nil || u.Scheme != "https" || u.Host == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" {
		return nil, errors.New("GEOCODIFICACAO_URL deve ser HTTPS sem credenciais ou query")
	}
	return &Cliente{URL: endpoint, Token: token, HTTP: &http.Client{Timeout: 8 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}}, nil
}
func (c *Cliente) Resolver(ctx context.Context, e Endereco) (Ponto, error) {
	if c.geoapify {
		return c.resolverGeoapify(ctx, e)
	}
	raw, _ := json.Marshal(e)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.URL, bytes.NewReader(raw))
	if err != nil {
		return Ponto{}, errors.New("configuração de geocodificação inválida")
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("User-Agent", "BemProximo-Backend/1.0")
	if c.Token != "" {
		req.Header.Set("Authorization", "Bearer "+c.Token)
	}
	res, err := c.HTTP.Do(req)
	if err != nil {
		return Ponto{}, errors.New("geocodificador indisponível")
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return Ponto{}, errors.New("geocodificação não resolvida")
	}
	var p Ponto
	dec := json.NewDecoder(io.LimitReader(res.Body, 4096))
	if dec.Decode(&p) != nil || p.Latitude == nil || p.Longitude == nil {
		return Ponto{}, errors.New("coordenadas ausentes")
	}
	lat, lng := *p.Latitude, *p.Longitude
	if math.IsNaN(lat) || math.IsNaN(lng) || math.IsInf(lat, 0) || math.IsInf(lng, 0) || lat < -90 || lat > 90 || lng < -180 || lng > 180 {
		return Ponto{}, errors.New("coordenadas inválidas")
	}
	return p, nil
}

// Uma linha por transação, SKIP LOCKED para múltiplas instâncias. O bloqueio
// impede gravar um resultado para o endereço antigo após uma edição concorrente.
// Falha adia por 6h, sem coordenada inventada e sem registrar endereço em logs.
func Processar(ctx context.Context, pool *pgxpool.Pool, c *Cliente) error {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	var id string
	var e Endereco
	err = tx.QueryRow(ctx, `SELECT e.id::text,COALESCE(e.cep,''),COALESCE(e.logradouro,''),COALESCE(e.numero,''),e.bairro,e.cidade,e.estado
 FROM public.endereco e JOIN public.usuario u ON u.id=e.usuario_id AND u.status='ATIVA'
 WHERE e.geocodificado_em IS NULL AND e.geocodificar_apos<=now()
 ORDER BY e.geocodificar_apos,e.id FOR UPDATE OF e SKIP LOCKED LIMIT 1`).Scan(&id, &e.CEP, &e.Logradouro, &e.Numero, &e.Bairro, &e.Cidade, &e.Estado)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}
	e.Estado = strings.TrimSpace(e.Estado)
	e.Pais = "BR"
	if c.geoapify {
		reservado, err := reservarCota(ctx, pool, c.limiteDiario)
		if err != nil {
			return err
		}
		if !reservado {
			return nil
		}
	}
	p, resolveErr := c.Resolver(ctx, e)
	if resolveErr != nil {
		_, err = tx.Exec(ctx, `UPDATE public.endereco SET geocodificar_apos=now()+interval '6 hours' WHERE id=$1::uuid`, id)
	} else {
		_, err = tx.Exec(ctx, `UPDATE public.endereco SET latitude=$2,longitude=$3,geocodificado_em=now() WHERE id=$1::uuid`, id, *p.Latitude, *p.Longitude)
	}
	if err != nil {
		return err
	}
	return tx.Commit(ctx)
}
func Manter(ctx context.Context, pool *pgxpool.Pool, c *Cliente) {
	if c == nil {
		return
	}
	ticker := time.NewTicker(2 * time.Second)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			tentativa, cancel := context.WithTimeout(ctx, 12*time.Second)
			if err := Processar(tentativa, pool, c); err != nil {
				// Não registrar erros SQL/HTTP brutos: podem conter endereço ou credenciais.
				log.Print("geocodificação: fila temporariamente indisponível; nova tentativa automática")
			}
			cancel()
		}
	}
}
