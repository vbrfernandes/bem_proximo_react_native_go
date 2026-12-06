/** Contratos de leitura da API Go — INT-03 (#221). */
import type { FotoPublicacaoApi } from '@/types/api';

export type TipoOportunidade = "pedido" | "oferta" | "campanha" | "instituicao";
export type OrdemOportunidades =
  "recentes" | "titulo" | "prioridade" | "proximidade";
export type PrioridadeOportunidades = "URGENTE" | "ALTA" | "MEDIA" | "BAIXA";

export interface ItemOportunidade {
  item_publicacao_id?: string;
  disponivel?: number;
  arrecadado?: number;
  id: string;
  nome: string;
  quantidade: number;
  unidade: string;
  categoria: string;
  prioridade?: string | null;
  condicao?: string | null;
  tamanho?: string | null;
}

export interface DadosCampanha {
  inicio: string;
  fim: string;
  forma_entrega: string;
}

export interface Oportunidade {
  latitude?: number;
  longitude?: number;
  distancia_metros?: number;
  id: string;
  tipo: TipoOportunidade;
  titulo: string;
  descricao: string;
  categoria: string;
  local: string;
  status: string;
  doacoes_em_andamento: boolean;
  /** Número de tipos de itens; quantidades físicas em itens[]. */
  quantidade: number;
  prioridade?: string | null;
  instituicao_id?: string | null;
  criado_em: string;
  autor_publico?: string;
  campanha?: DadosCampanha;
  itens: ItemOportunidade[];
  fotos?: FotoPublicacaoApi[];
}

export interface PaginaOportunidades {
  dados: Oportunidade[];
  pagina: number;
  limite: number;
  proxima_pagina: number | null;
}

export interface ConsultaOportunidades {
  latitude?: number;
  longitude?: number;
  distancia_maxima?: number;
  mapa?: boolean;
  tipo?: TipoOportunidade;
  busca?: string;
  categoria?: string;
  prioridade?: PrioridadeOportunidades;
  localizacao?: string;
  ordem?: OrdemOportunidades;
  pagina?: number;
  limite?: number;
}
