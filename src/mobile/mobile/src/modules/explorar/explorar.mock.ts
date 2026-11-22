export type CategoriaPublicacao =
  | 'pedido'
  | 'oferta'
  | 'campanha'
  | 'instituicao';

export interface PublicacaoMock {
  id: string;
  tipo: CategoriaPublicacao;
  titulo: string;
  descricao: string;
  categoria: string;
  local: string;
  distancia: string;
  criadoEm: string;
  prioridade?: 'Alta' | 'Média' | 'Baixa';
  status?: string;
  quantidade: string;
}

export const publicacoesMock: PublicacaoMock[] = [
  {
    id: '1',
    tipo: 'pedido',
    titulo: 'Alimentos para famílias',
    descricao: 'Arroz, feijão, leite e alimentos não perecíveis.',
    categoria: 'Alimentos',
    local: 'Centro, Belo Horizonte',
    distancia: '1,2 km',
    criadoEm: '2026-11-15',
    prioridade: 'Alta',
    quantidade: '20 itens necessários',
  },
  {
    id: '2',
    tipo: 'oferta',
    titulo: 'Roupas infantis',
    descricao: 'Peças em bom estado disponíveis para doação.',
    categoria: 'Roupas',
    local: 'Santa Efigênia, Belo Horizonte',
    distancia: '2,5 km',
    criadoEm: '2026-11-16',
    status: 'Disponível',
    quantidade: '15 peças disponíveis',
  },
  {
    id: '3',
    tipo: 'campanha',
    titulo: 'Material escolar',
    descricao: 'Arrecadação de cadernos, lápis e mochilas.',
    categoria: 'Educação',
    local: 'Pampulha, Belo Horizonte',
    distancia: '4,0 km',
    criadoEm: '2026-11-18',
    status: 'Em andamento',
    quantidade: 'Campanha ativa',
  },
  {
    id: '4',
    tipo: 'instituicao',
    titulo: 'Instituto Esperança',
    descricao:
      'Organização de apoio a famílias em situação de vulnerabilidade.',
    categoria: 'ONG',
    local: 'Funcionários, Belo Horizonte',
    distancia: '3,1 km',
    criadoEm: '2026-11-14',
    status: 'Instituição cadastrada',
    quantidade: 'Instituição',
  },
  {
    id: '5',
    tipo: 'pedido',
    titulo: 'Cobertores para o inverno',
    descricao: 'Famílias precisam de cobertores e agasalhos.',
    categoria: 'Vestuário',
    local: 'Barreiro, Belo Horizonte',
    distancia: '6,2 km',
    criadoEm: '2026-11-17',
    prioridade: 'Média',
    quantidade: '10 itens necessários',
  },
  {
    id: '6',
    tipo: 'oferta',
    titulo: 'Móveis para doação',
    descricao: 'Mesa e cadeiras em boas condições.',
    categoria: 'Móveis',
    local: 'Sagrada Família, Belo Horizonte',
    distancia: '5,4 km',
    criadoEm: '2026-11-13',
    status: 'Disponível',
    quantidade: '3 itens disponíveis',
  },
];

export const categoriasExplorar = [
  { id: 'todos', label: 'Todos' },
  { id: 'pedido', label: 'Pedidos' },
  { id: 'oferta', label: 'Ofertas' },
  { id: 'campanha', label: 'Campanhas' },
  { id: 'instituicao', label: 'Instituições' },
] as const;
