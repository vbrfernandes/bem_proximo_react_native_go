/**
 * Conteúdo ilustrativo para a UI-00.
 * Não representa publicações reais nem substitui a API de oportunidades.
 * A UI-B01 (#177) poderá reutilizar os dados e substituí-los pelos contratos
 * de publicação quando o respectivo fluxo estiver disponível.
 */
export type TipoOportunidade = 'necessidade' | 'oferta' | 'campanha';

export interface OportunidadeDestaqueMock {
  id: string;
  tipo: TipoOportunidade;
  tipoLabel: string;
  titulo: string;
  descricao: string;
  categoria: string;
  icone: string;
  local: string;
  detalhe: string;
}

export const oportunidadesDestaqueMock: OportunidadeDestaqueMock[] = [
  {
    id: 'demo-necessidade-alimentos',
    tipo: 'necessidade',
    tipoLabel: 'Pedido',
    titulo: 'Alimentos para famílias',
    descricao: 'Arroz, leite e alimentos não perecíveis.',
    categoria: 'Alimentos',
    icone: '🥫',
    local: 'Centro · Belo Horizonte',
    detalhe: 'Itens necessários',
  },
  {
    id: 'demo-oferta-roupas',
    tipo: 'oferta',
    tipoLabel: 'Oferta',
    titulo: 'Roupas em bom estado',
    descricao: 'Peças infantis disponíveis para doação.',
    categoria: 'Roupas',
    icone: '👕',
    local: 'Santa Efigênia · Belo Horizonte',
    detalhe: 'Itens disponíveis',
  },
  {
    id: 'demo-campanha-escola',
    tipo: 'campanha',
    tipoLabel: 'Campanha',
    titulo: 'Material escolar para estudantes',
    descricao: 'Arrecadação de cadernos, lápis e mochilas.',
    categoria: 'Educação',
    icone: '📚',
    local: 'Pampulha · Belo Horizonte',
    detalhe: 'Arrecadação',
  },
];
