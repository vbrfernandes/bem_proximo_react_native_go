package oportunidades

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/ICEI-PUC-Minas-PMV-ADS/pmv-ads-2026-2-e3-proj-mov-t4-bemproximo/backend/internal/publicacoes"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var ErrSemConsentimento = errors.New("localização não autorizada")

var ErrNaoEncontrada = errors.New("oportunidade não encontrada")

type Item struct {
	ID               string  `json:"id"`
	ItemPublicacaoID string  `json:"item_publicacao_id"`
	Disponivel       int     `json:"disponivel"`
	Arrecadado       int     `json:"arrecadado"`
	Nome             string  `json:"nome"`
	Quantidade       int     `json:"quantidade"`
	Unidade          string  `json:"unidade"`
	Categoria        string  `json:"categoria"`
	Prioridade       *string `json:"prioridade,omitempty"`
	Condicao         *string `json:"condicao,omitempty"`
	Tamanho          *string `json:"tamanho,omitempty"`
}

type Oportunidade struct {
	Latitude           *float64                     `json:"latitude,omitempty"`
	Longitude          *float64                     `json:"longitude,omitempty"`
	DistanciaMetros    *float64                     `json:"distancia_metros,omitempty"`
	ID                 string                       `json:"id"`
	Tipo               string                       `json:"tipo"`
	Titulo             string                       `json:"titulo"`
	Descricao          string                       `json:"descricao"`
	Categoria          string                       `json:"categoria"`
	Local              string                       `json:"local"`
	Status             string                       `json:"status"`
	Quantidade         int                          `json:"quantidade"`
	Prioridade         *string                      `json:"prioridade,omitempty"`
	InstituicaoID      *string                      `json:"instituicao_id,omitempty"`
	CriadoEm           time.Time                    `json:"criado_em"`
	Itens              []Item                       `json:"itens"`
	DoacoesEmAndamento bool                         `json:"doacoes_em_andamento"`
	Fotos              []publicacoes.FotoPublicacao `json:"fotos"`
	AutorPublico       string                       `json:"autor_publico,omitempty"`
	Campanha           *DadosCampanha               `json:"campanha,omitempty"`
}
type DadosCampanha struct {
	Inicio       string `json:"inicio"`
	Fim          string `json:"fim"`
	FormaEntrega string `json:"forma_entrega"`
}

type Pagina struct {
	Dados         []Oportunidade `json:"dados"`
	Pagina        int            `json:"pagina"`
	Limite        int            `json:"limite"`
	ProximaPagina *int           `json:"proxima_pagina"`
}

type Filtros struct {
	Latitude        *float64
	Longitude       *float64
	DistanciaMaxima *float64
	SomenteMapa     bool
	UsuarioID       string
	Tipo            string
	Busca           string
	Categoria       string
	Prioridade      string
	Localizacao     string
	Ordem           string
	Pagina          int
	Limite          int
}

type Repositorio struct{ pool *pgxpool.Pool }

func NovoRepositorio(pool *pgxpool.Pool) *Repositorio {
	if pool == nil {
		panic("pool PostgreSQL obrigatório")
	}
	return &Repositorio{pool: pool}
}

// Exibe somente publicações ATIVAS de contas ATIVAS e instituições ATIVAS.
// Endereço completo, documentos, telefones e dados de responsáveis não entram na consulta.
// Distâncias são calculadas exclusivamente até coordenadas publicáveis.
const consultaBase = `
WITH pontos AS (
 SELECT e.id,
 -- Grade estável de 0,02° (aprox. 2 km); todas as consultas usam o mesmo ponto
 -- público, impedindo recuperação da posição privada por triangulação de distâncias.
 CASE WHEN pref.aparecer_mapa AND e.latitude IS NOT NULL AND e.longitude IS NOT NULL THEN
  CASE WHEN cj.usuario_id IS NOT NULL THEN e.latitude::double precision
   ELSE LEAST(89.99,GREATEST(-89.99,(floor(e.latitude::double precision/0.02)+0.5)*0.02)) END END AS latitude,
 CASE WHEN pref.aparecer_mapa AND e.latitude IS NOT NULL AND e.longitude IS NOT NULL THEN
  CASE WHEN cj.usuario_id IS NOT NULL THEN e.longitude::double precision
   ELSE LEAST(179.99,GREATEST(-179.99,(floor(e.longitude::double precision/0.02)+0.5)*0.02)) END END AS longitude
 FROM public.endereco e
 LEFT JOIN public.preferencia_localizacao pref ON pref.usuario_id=e.usuario_id
 LEFT JOIN public.usuario_cnpj cj ON cj.usuario_id=e.usuario_id
), oportunidades AS (
 SELECT
  p.id::text AS id,
  CASE WHEN n.publicacao_id IS NOT NULL THEN 'pedido'
       WHEN o.publicacao_id IS NOT NULL THEN 'oferta'
       ELSE 'campanha' END::text AS tipo,
  p.titulo::text AS titulo,
  COALESCE(p.descricao, '')::text AS descricao,
  COALESCE((
   SELECT cat.nome FROM public.item_publicacao ip
   JOIN public.item it ON it.id = ip.item_id
   JOIN public.categoria cat ON cat.id = it.categoria_id
   WHERE ip.publicacao_id = p.id ORDER BY cat.nome LIMIT 1
  ), 'Geral')::text AS categoria,
  TRIM(CONCAT_WS(', ', NULLIF(e.bairro,''), NULLIF(e.cidade,''), NULLIF(e.estado,'')))::text AS local,
  p.status::text AS status,
  (SELECT COUNT(DISTINCT ip.item_id)::int FROM public.item_publicacao ip WHERE ip.publicacao_id=p.id) AS quantidade,
  (SELECT ip.prioridade::text FROM public.item_publicacao ip
   WHERE ip.publicacao_id=p.id AND ip.prioridade IS NOT NULL
   ORDER BY CASE ip.prioridade::text WHEN 'URGENTE' THEN 0 WHEN 'ALTA' THEN 1 WHEN 'MEDIA' THEN 2 ELSE 3 END
   LIMIT 1)::text AS prioridade,
  CASE WHEN i.usuario_cnpj_id IS NOT NULL THEN i.usuario_cnpj_id::text ELSE NULL END::text AS instituicao_id,
  p.criado_em,
  COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
     'id', ip.item_id::text, 'item_publicacao_id', ip.id::text,
     'disponivel', GREATEST(0, ip.quantidade-COALESCE((SELECT SUM(di.quantidade) FROM public.item_doacao di JOIN public.doacao d ON d.id=di.doacao_id WHERE di.item_publicacao_id=ip.id AND d.status<>'CANCELADA'),0)),
     'arrecadado', COALESCE((SELECT SUM(di.quantidade) FROM public.item_doacao di JOIN public.doacao d ON d.id=di.doacao_id WHERE di.item_publicacao_id=ip.id AND d.status='CONCLUIDA'),0),
     'nome', it.nome, 'quantidade', ip.quantidade,
     'unidade', ip.unidade, 'categoria', cat.nome, 'prioridade', ip.prioridade::text,
 'condicao', ip.condicao::text, 'tamanho', ip.tamanho

    ) ORDER BY it.nome)
    FROM public.item_publicacao ip
    JOIN public.item it ON it.id = ip.item_id
    JOIN public.categoria cat ON cat.id = it.categoria_id
    WHERE ip.publicacao_id=p.id
  ), '[]'::jsonb) AS itens,
  EXISTS (
   SELECT 1
   FROM public.doacao d
   WHERE d.publicacao_id = p.id
    AND d.status IN (
     'EM_NEGOCIACAO',
     'AGUARDANDO_ENTREGA',
     'AGUARDANDO_CONFIRMACAO'
    )
  ) AS doacoes_em_andamento,
  ponto.latitude,
  ponto.longitude,
  COALESCE((
    SELECT jsonb_agg(
      jsonb_build_object(
        'id', f.id::text,
        'publicacao_id', f.publicacao_id::text,
        'tipo_mime', f.tipo_mime,
        'tamanho_bytes', f.tamanho_bytes,
        'ordem', f.ordem,
        'criado_em', f.criado_em
      ) ORDER BY f.ordem
    )
    FROM public.publicacao_foto f
    WHERE f.publicacao_id = p.id
  ), '[]'::jsonb) AS fotos
 FROM public.publicacao p
 JOIN public.usuario u ON u.id=p.usuario_id AND u.status='ATIVA'
 LEFT JOIN public.endereco e ON e.id=p.endereco_id AND e.usuario_id=p.usuario_id
 LEFT JOIN pontos ponto ON ponto.id=e.id
 LEFT JOIN public.necessidade n ON n.publicacao_id=p.id
 LEFT JOIN public.oferta o ON o.publicacao_id=p.id
 LEFT JOIN public.campanha ca ON ca.publicacao_id=p.id
 LEFT JOIN public.instituicao i ON i.usuario_cnpj_id=p.usuario_id
 WHERE p.status='ATIVA' AND NOT p.fotos_pendentes
  AND (ca.publicacao_id IS NULL OR ca.fim >= (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date)
  AND (n.publicacao_id IS NOT NULL OR o.publicacao_id IS NOT NULL OR ca.publicacao_id IS NOT NULL)

 UNION ALL

 SELECT i.usuario_cnpj_id::text, 'instituicao'::text,
  cj.nome_fantasia::text, ''::text,
  i.tipo_instituicao::text,
  COALESCE(TRIM(CONCAT_WS(', ', NULLIF(e.bairro,''), NULLIF(e.cidade,''), NULLIF(e.estado,''))), '')::text,
  'ATIVA'::text, 0::int, NULL::text, i.usuario_cnpj_id::text, u.criado_em,
  '[]'::jsonb,
  false::boolean,
  ponto.latitude,
  ponto.longitude,
  '[]'::jsonb AS fotos
 FROM public.instituicao i
 JOIN public.usuario u ON u.id=i.usuario_cnpj_id AND u.status='ATIVA'
 JOIN public.usuario_cnpj cj ON cj.usuario_id=i.usuario_cnpj_id
 LEFT JOIN LATERAL (
  SELECT id,bairro,cidade,estado FROM public.endereco
  WHERE usuario_id=i.usuario_cnpj_id
  ORDER BY principal DESC, (cep IS NULL) ASC, criado_em ASC, id ASC LIMIT 1
 ) e ON TRUE
 LEFT JOIN pontos ponto ON ponto.id=e.id
)
`
const campos = "id,tipo,titulo,descricao,categoria,local,status,quantidade,prioridade,instituicao_id,criado_em,itens,doacoes_em_andamento,latitude,longitude,fotos"

func lerOportunidade(rows pgx.Rows) (Oportunidade, error) { return lerComDistancia(rows, false) }
func lerComDistancia(
	rows pgx.Rows,
	distancia bool,
) (Oportunidade, error) {
	var o Oportunidade
	var raw []byte
	var rawFotos []byte

	destinos := []any{
		&o.ID,
		&o.Tipo,
		&o.Titulo,
		&o.Descricao,
		&o.Categoria,
		&o.Local,
		&o.Status,
		&o.Quantidade,
		&o.Prioridade,
		&o.InstituicaoID,
		&o.CriadoEm,
		&raw,
		&o.DoacoesEmAndamento,
		&o.Latitude,
		&o.Longitude,
		&rawFotos,
	}

	if distancia {
		destinos = append(destinos, &o.DistanciaMetros)
	}

	err := rows.Scan(destinos...)
	if err != nil {
		return o, err
	}

	if err = json.Unmarshal(raw, &o.Itens); err != nil {
		return o, err
	}

	if o.Itens == nil {
		o.Itens = []Item{}
	}

	if err = json.Unmarshal(rawFotos, &o.Fotos); err != nil {
		return o, err
	}

	if o.Fotos == nil {
		o.Fotos = []publicacoes.FotoPublicacao{}
	}

	return o, nil
}
func (r *Repositorio) Listar(ctx context.Context, f Filtros) (Pagina, error) {
	if f.Latitude != nil {
		var permitido bool
		if err := r.pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM public.preferencia_localizacao pref JOIN public.usuario u ON u.id=pref.usuario_id AND u.status='ATIVA' WHERE pref.usuario_id=$1::uuid AND pref.usar_localizacao)`, f.UsuarioID).Scan(&permitido); err != nil {
			return Pagina{}, err
		}
		if !permitido {
			return Pagina{}, ErrSemConsentimento
		}
	}

	order := "criado_em DESC,id DESC,tipo ASC"
	if f.Ordem == "titulo" {
		order = "titulo ASC,id ASC,tipo ASC"
	}
	if f.Ordem == "prioridade" {
		order = "CASE prioridade WHEN 'URGENTE' THEN 0 WHEN 'ALTA' THEN 1 WHEN 'MEDIA' THEN 2 WHEN 'BAIXA' THEN 3 ELSE 4 END ASC,criado_em DESC,id DESC,tipo ASC"
	}
	if f.Ordem == "proximidade" {
		order = "distancia_metros ASC NULLS LAST,id ASC,tipo ASC"
	}

	query := consultaBase + `, medidas AS (SELECT *,
 CASE WHEN $8::double precision IS NOT NULL AND latitude IS NOT NULL AND longitude IS NOT NULL THEN
 extensions.ST_Distance(extensions.ST_SetSRID(extensions.ST_MakePoint(longitude,latitude),4326)::extensions.geography,
 extensions.ST_SetSRID(extensions.ST_MakePoint($9::double precision,$8::double precision),4326)::extensions.geography)
 END AS distancia_metros FROM oportunidades)
 SELECT ` + campos + `,distancia_metros FROM medidas
 WHERE ($1='' OR tipo=$1)
  AND ($2='' OR titulo ILIKE '%'||$2||'%' ESCAPE '!' OR descricao ILIKE '%'||$2||'%' ESCAPE '!'
   OR categoria ILIKE '%'||$2||'%' ESCAPE '!' OR local ILIKE '%'||$2||'%' ESCAPE '!'
   OR EXISTS (
    SELECT 1 FROM jsonb_array_elements(itens) AS item(dados)
    WHERE (item.dados->>'categoria') ILIKE '%'||$2||'%' ESCAPE '!'
   ))
  AND ($3='' OR LOWER(categoria)=LOWER($3)
    OR EXISTS (
      SELECT 1 FROM jsonb_array_elements(itens) AS item(dados)
      WHERE LOWER(item.dados->>'categoria')=LOWER($3)
    ))
  AND ($4='' OR prioridade=$4)
  AND ($5='' OR local ILIKE '%'||$5||'%' ESCAPE '!')
 AND (NOT $10::boolean OR (latitude IS NOT NULL AND longitude IS NOT NULL))
 AND ($11::double precision IS NULL OR distancia_metros <= $11)
 ORDER BY ` + order + " LIMIT $6 OFFSET $7"
	rows, err := r.pool.Query(ctx, query, f.Tipo, escaparBusca(strings.TrimSpace(f.Busca)), strings.TrimSpace(f.Categoria), f.Prioridade, escaparBusca(strings.TrimSpace(f.Localizacao)), f.Limite+1, (f.Pagina-1)*f.Limite, f.Latitude, f.Longitude, f.SomenteMapa, f.DistanciaMaxima)
	if err != nil {
		return Pagina{}, fmt.Errorf("listar oportunidades: %w", err)
	}
	defer rows.Close()
	out := Pagina{Dados: []Oportunidade{}, Pagina: f.Pagina, Limite: f.Limite}
	for rows.Next() {
		item, err := lerComDistancia(rows, true)
		if err != nil {
			return Pagina{}, fmt.Errorf("ler oportunidade: %w", err)
		}
		if len(out.Dados) == f.Limite {
			next := f.Pagina + 1
			out.ProximaPagina = &next
			break
		}
		out.Dados = append(out.Dados, item)
	}
	if err := rows.Err(); err != nil {
		return Pagina{}, fmt.Errorf("percorrer oportunidades: %w", err)
	}
	return out, nil
}

func (r *Repositorio) Detalhar(ctx context.Context, id, tipo string) (Oportunidade, error) {
	query := consultaBase + " SELECT " + campos + " FROM oportunidades WHERE id=$1 AND tipo=$2 LIMIT 1"
	rows, err := r.pool.Query(ctx, query, id, tipo)
	if err != nil {
		return Oportunidade{}, fmt.Errorf("consultar oportunidade: %w", err)
	}
	defer rows.Close()
	if !rows.Next() {
		if err := rows.Err(); err != nil {
			return Oportunidade{}, fmt.Errorf("consultar oportunidade: %w", err)
		}
		return Oportunidade{}, ErrNaoEncontrada
	}
	item, err := lerOportunidade(rows)
	if err != nil {
		return Oportunidade{}, fmt.Errorf("ler detalhe: %w", err)
	}
	// O detalhe institucional permanece atendido pelo contrato original;
	// campos de publicação só são consultados para pedido, oferta e campanha.
	if tipo == "instituicao" {
		return item, nil
	}
	// Os campos adicionais existem somente no detalhe, não na listagem.
	// Não se expõe nome civil, documento, responsável, contato ou endereço exato.
	rows.Close()
	var nomeFantasia *string
	var inicio *string
	var fim *string
	var formaEntrega *string
	err = r.pool.QueryRow(ctx, `
  SELECT cj.nome_fantasia, ca.inicio::text, ca.fim::text, ca.forma_entrega
  FROM public.publicacao p
  JOIN public.usuario u ON u.id=p.usuario_id AND u.status='ATIVA'
  LEFT JOIN public.instituicao i ON i.usuario_cnpj_id=p.usuario_id
  LEFT JOIN public.usuario_cnpj cj ON cj.usuario_id=i.usuario_cnpj_id
  LEFT JOIN public.campanha ca ON ca.publicacao_id=p.id
  WHERE p.id=$1::uuid AND p.status='ATIVA' AND NOT p.fotos_pendentes
   AND (ca.publicacao_id IS NULL OR ca.fim >= (statement_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date)
 `, id).Scan(&nomeFantasia, &inicio, &fim, &formaEntrega)
	if errors.Is(err, pgx.ErrNoRows) {
		return Oportunidade{}, ErrNaoEncontrada
	}
	if err != nil {
		return Oportunidade{}, fmt.Errorf("ler dados públicos do detalhe: %w", err)
	}
	if nomeFantasia != nil && strings.TrimSpace(*nomeFantasia) != "" {
		item.AutorPublico = *nomeFantasia
	} else {
		item.AutorPublico = "Pessoa participante"
	}
	if tipo == "campanha" && inicio != nil && fim != nil && formaEntrega != nil {
		item.Campanha = &DadosCampanha{Inicio: *inicio, Fim: *fim, FormaEntrega: *formaEntrega}
	}
	return item, nil
}

// Usa ! como escape para que %, _ e o próprio escape sejam texto literal.
func escaparBusca(busca string) string {
	return strings.NewReplacer("!", "!!", "%", "!%", "_", "!_").Replace(busca)
}
