package geocodificacao

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var ErrResultadoImpreciso = errors.New("geocodificador não identificou o endereço completo com precisão suficiente")

// NovoClienteConfigurado preserva o gateway genérico e exige escolha inequívoca.
// A chave Geoapify nunca é colocada na URL do gateway nem em respostas/logs.
func NovoClienteConfigurado(endpoint, token, chaveGeoapify, limite string) (*Cliente, error) {
	chaveGeoapify = strings.TrimSpace(chaveGeoapify)
	if chaveGeoapify == "" {
		return NovoCliente(endpoint, token)
	}
	if strings.TrimSpace(endpoint) != "" {
		return nil, errors.New("configure GEOAPIFY_API_KEY ou GEOCODIFICACAO_URL, não ambos")
	}
	maximo := 2500
	if strings.TrimSpace(limite) != "" {
		n, err := strconv.Atoi(strings.TrimSpace(limite))
		if err != nil || n < 1 || n > 10000000 {
			return nil, errors.New("GEOAPIFY_LIMITE_DIARIO deve ser inteiro entre 1 e 10000000")
		}
		maximo = n
	}
	return &Cliente{URL: "https://api.geoapify.com/v1/geocode/search", Token: chaveGeoapify, geoapify: true, limiteDiario: maximo, HTTP: &http.Client{
		Timeout: 8 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}}, nil
}

func (c *Cliente) resolverGeoapify(ctx context.Context, e Endereco) (Ponto, error) {
	u, err := url.Parse(c.URL)
	if err != nil {
		return Ponto{}, errors.New("configuração do Geoapify inválida")
	}
	componentes := []string{}
	rua := strings.TrimSpace(strings.TrimSpace(e.Logradouro) + " " + strings.TrimSpace(e.Numero))
	for _, v := range []string{rua, e.Bairro, e.Cidade, e.Estado, e.CEP, "Brasil"} {
		if v = strings.TrimSpace(v); v != "" {
			componentes = append(componentes, v)
		}
	}
	q := u.Query()
	q.Set("text", strings.Join(componentes, ", "))
	q.Set("filter", "countrycode:br")
	q.Set("format", "json")
	q.Set("limit", "1")
	q.Set("lang", "pt")
	q.Set("apiKey", c.Token)
	u.RawQuery = q.Encode()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, u.String(), nil)
	if err != nil {
		return Ponto{}, errors.New("requisição de geocodificação inválida")
	}
	req.Header.Set("User-Agent", "BemProximo-Backend/1.0")
	req.Header.Set("Accept", "application/json")
	res, err := c.HTTP.Do(req)
	if err != nil {
		return Ponto{}, errors.New("Geoapify indisponível")
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return Ponto{}, fmt.Errorf("Geoapify retornou HTTP %d", res.StatusCode)
	}
	var dados struct {
		Resultados []struct {
			Latitude  *float64 `json:"lat"`
			Longitude *float64 `json:"lon"`
			Tipo      string   `json:"result_type"`
			Pais      string   `json:"country_code"`
			Numero    string   `json:"housenumber"`
			Rank      struct {
				Confidence float64 `json:"confidence"`
				Building   float64 `json:"confidence_building_level"`
			} `json:"rank"`
		} `json:"results"`
	}
	body, err := io.ReadAll(io.LimitReader(res.Body, 32769))
	if err != nil || len(body) > 32768 || json.Unmarshal(body, &dados) != nil || len(dados.Resultados) != 1 {
		return Ponto{}, errors.New("resposta Geoapify inválida ou sem resultado")
	}
	r := dados.Resultados[0]
	// Nunca promover centro de cidade/CEP/rua a coordenada exata de instituição.
	// Resultado de prédio/estabelecimento só é aceito quando há número correspondente.
	if r.Pais != "br" || (r.Tipo != "building" && r.Tipo != "amenity") || strings.TrimSpace(e.Numero) == "" || !strings.EqualFold(strings.TrimSpace(r.Numero), strings.TrimSpace(e.Numero)) || r.Rank.Confidence != 1 || r.Rank.Building != 1 {
		return Ponto{}, ErrResultadoImpreciso
	}
	if r.Latitude == nil || r.Longitude == nil {
		return Ponto{}, errors.New("Geoapify não retornou coordenadas")
	}
	lat, lng := *r.Latitude, *r.Longitude
	if math.IsNaN(lat) || math.IsNaN(lng) || math.IsInf(lat, 0) || math.IsInf(lng, 0) || lat < -90 || lat > 90 || lng < -180 || lng > 180 {
		return Ponto{}, errors.New("coordenadas Geoapify inválidas")
	}
	return Ponto{Latitude: r.Latitude, Longitude: r.Longitude}, nil
}

// A mesma linha de cota é compartilhada pelas instâncias. Conta inclusive respostas
// vazias/erros. A reserva independente limita os inícios a 1/s e permanece
// contabilizada mesmo se a persistência do endereço ou sua transação falhar.
func reservarCota(ctx context.Context, pool *pgxpool.Pool, limite int) (bool, error) {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return false, err
	}
	defer tx.Rollback(ctx)
	var quantidade int
	err = tx.QueryRow(ctx, `INSERT INTO public.geocodificacao_cota AS cota(provedor,dia,solicitacoes,ultima_solicitacao)
 VALUES('geoapify',(clock_timestamp() AT TIME ZONE 'UTC')::date,1,clock_timestamp())
 ON CONFLICT(provedor,dia) DO UPDATE SET solicitacoes=cota.solicitacoes+1,ultima_solicitacao=clock_timestamp()
 WHERE cota.solicitacoes<$1 AND cota.ultima_solicitacao<=clock_timestamp()-interval '1 second'
 RETURNING solicitacoes`, limite).Scan(&quantidade)
	if errors.Is(err, pgx.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	if err = tx.Commit(ctx); err != nil {
		return false, err
	}
	return true, nil
}
