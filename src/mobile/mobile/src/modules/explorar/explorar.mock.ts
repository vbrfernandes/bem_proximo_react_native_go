export type CategoriaPublicacao =
  | "pedido"
  | "oferta"
  | "campanha"
  | "instituicao";

export interface PublicacaoMock {
  id: string;
  tipo: CategoriaPublicacao;
  titulo: string;
  descricao: string;
  categoria: string;
  local: string;
  distancia: string;
  prioridade?: "Urgente" | "Alta" | "Média" | "Baixa";
  status?: string;
  quantidade: string;

  // Campos opcionais para campanhas demonstrativas
  instituicao?: string;
  progressoAtual?: number;
  progressoMeta?: number;
  prazo?: string;
}


export const publicacoesMock: PublicacaoMock[] = [
  {
    id: 'pedido-1',
    tipo: 'pedido',
    titulo: 'Preciso de cesta básica',
    descricao: 'Alimentos não perecíveis para famílias.',
    categoria: 'Alimentos',
    local: 'Glória, BH',
    distancia: '1,2 km',
    prioridade: 'Urgente',
    quantidade: '20 itens necessários',
  },
  {
    id: 'pedido-2',
    tipo: 'pedido',
    titulo: 'Agasalhos infantis',
    descricao: 'Roupas de inverno para crianças.',
    categoria: 'Roupas',
    local: 'Lourdes, BH',
    distancia: '1,8 km',
    prioridade: 'Alta',
    quantidade: '15 peças necessárias',
  },
  {
    id: 'pedido-3',
    tipo: 'pedido',
    titulo: 'Itens de higiene',
    descricao: 'Produtos de higiene pessoal.',
    categoria: 'Higiene',
    local: 'Savassi, BH',
    distancia: '2,1 km',
    prioridade: 'Média',
    quantidade: '10 itens necessários',
  },
  {
    id: 'pedido-4',
    tipo: 'pedido',
    titulo: 'Material escolar',
    descricao: 'Cadernos, lápis e mochilas.',
    categoria: 'Educação',
    local: 'Centro, BH',
    distancia: '2,0 km',
    prioridade: 'Média',
    quantidade: '12 itens necessários',
  },
  {
    id: 'pedido-5',
    tipo: 'pedido',
    titulo: 'Brinquedos para o Dia das Crianças',
    descricao: 'Brinquedos em bom estado.',
    categoria: 'Brinquedos',
    local: 'Funcionários, BH',
    distancia: '2,6 km',
    prioridade: 'Baixa',
    quantidade: '8 itens necessários',
  },
  {
    id: 'oferta-1',
    tipo: 'oferta',
    titulo: 'Cesta básica disponível',
    descricao: 'Alimentos disponíveis para doação.',
    categoria: 'Alimentos',
    local: 'Lourdes, BH',
    distancia: '800 m',
    status: 'Disponível',
    quantidade: '1 cesta básica',
  },
  {
    id: 'oferta-2',
    tipo: 'oferta',
    titulo: 'Roupas de inverno',
    descricao: 'Peças em bom estado.',
    categoria: 'Roupas',
    local: 'Savassi, BH',
    distancia: '1,5 km',
    status: 'Disponível',
    quantidade: '10 peças disponíveis',
  },
  {
    id: 'campanha-1',
    tipo: 'campanha',
    titulo: 'Campanha do agasalho',
    descricao: 'Arrecadação de agasalhos para familias atendidas pelas instituição neste inverno.',
    categoria: 'Roupas',
    local: 'Centro, BH',
    distancia: '1,6 km',
    instituicao: 'Instituto Esperança',
    progressoAtual: 18,
    progressoMeta: 40,
    prazo: '30/11',
    status: 'Em andamento',
    quantidade: '18 de 40 agasalhos',
  },
  {
    id: 'instituicao-1',
    tipo: 'instituicao',
    titulo: 'Instituto Esperança',
    descricao: 'Organização de apoio a famílias.',
    categoria: 'ONG',
    local: 'Centro, BH',
    distancia: '2,2 km',
    status: 'Instituição cadastrada',
    quantidade: 'Instituição',
  },
];



export const categoriasExplorar = [
  { id: 'pedido', label: 'Pedidos' },
  { id: 'oferta', label: 'Ofertas' },
  { id: 'campanha', label: 'Campanhas' },
  { id: 'instituicao', label: 'Instituições' },
] as const;

