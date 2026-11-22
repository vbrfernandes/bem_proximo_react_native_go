/**
 * Tipos do fluxo C · Publicar (UI-C01, #181).
 *
 * Seguem o modelo de dados de docs/05 (PUBLICACAO, NECESSIDADE, ITEM e
 * ITEM_PUBLICACAO). Ainda não há endpoint: a integração real fica para a #222.
 */
import type { EnderecoInicial } from '@/types/api';

export type TipoPublicacao = 'necessidade' | 'oferta' | 'campanha';

/** Domínio `Prioridade` de ITEM_PUBLICACAO (docs/05). Na tela aparece como "Urgência". */
export type Prioridade = 'BAIXA' | 'MEDIA' | 'ALTA' | 'URGENTE';

export interface Categoria {
  id: string;
  nome: string;
}

/** Linha de ITEM: tipo de item do catálogo, sempre ligado a uma categoria. */
export interface ItemCatalogo {
  id: string;
  categoria_id: string;
  nome: string;
  /** Unidade sugerida para ITEM_PUBLICACAO.unidade. */
  unidade: string;
}

/**
 * Endereço do usuário que pode ser usado na publicação.
 * Mesmo formato do EnderecoUsuario da #227: quando ela entrar na release, troque
 * este tipo por EnderecoUsuario e o mock por useEnderecoSelecionado().
 */
export interface EnderecoPublicacao extends EnderecoInicial {
  id: string;
  principal: boolean;
}

/** Corpo que a #222 vai enviar ao criar uma necessidade. */
export interface NovaNecessidade {
  tipo: 'NECESSIDADE';
  titulo: string;
  descricao: string;
  /** Opcional (docs/05): sem endereço, a publicação não aparece no mapa. */
  endereco_id: string | null;
  recorrente: boolean;
  itens: {
    item_id: string;
    quantidade: number;
    unidade: string;
    prioridade: Prioridade;
  }[];
}
