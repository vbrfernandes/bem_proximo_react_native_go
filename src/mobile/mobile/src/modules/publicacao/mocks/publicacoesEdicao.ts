
import type { EnderecoPublicacao } from '../tipos';
import type { FormularioNecessidade } from '../utils/necessidade';
import { enderecosMock } from './enderecos';

export type CondicaoOferta = 'NOVO' | 'BOM_ESTADO' | 'USADO';
export type ContatoOferta = 'CHAT' | 'TELEFONE' | 'EMAIL';

export type OfertaEdicaoMock = {
  id: string;
  tipo: 'oferta';
  categoriaId: string;
  itemId: string | null;
  titulo: string;
  descricao: string;
  quantidade: string;
  condicao: CondicaoOferta;
  enderecoId: string | null;
  contato: ContatoOferta;
  fotos: number;
  mostrarNoMapa: boolean;
};

export type NecessidadeEdicaoMock = {
  id: string;
  tipo: 'necessidade';
  formulario: FormularioNecessidade;
};

export type PublicacaoEdicaoMock = OfertaEdicaoMock | NecessidadeEdicaoMock;

// Endereço exclusivo da demonstração, sem alterar os endereços do fluxo C.
export const enderecosEdicaoMock: EnderecoPublicacao[] = [
  ...enderecosMock,
  {
    id: 'endereco-edicao-lourdes',
    principal: false,
    cep: '30170000',
    logradouro: 'Rua da Bahia',
    numero: '1500',
    bairro: 'Lourdes',
    cidade: 'Belo Horizonte',
    estado: 'MG',
  },
];

// Exemplos estáticos: não representam dados obtidos de um usuário ou da API.
export const publicacoesEdicaoMock: PublicacaoEdicaoMock[] = [
  {
    id: 'oferta-demo-1',
    tipo: 'oferta',
    categoriaId: 'alimentos',
    itemId: 'cesta-basica',
    titulo: 'Cesta básica disponível',
    descricao: 'Doação de cesta básica com alimentos essenciais.',
    quantidade: '2',
    condicao: 'BOM_ESTADO',
    enderecoId: 'endereco-edicao-lourdes',
    contato: 'CHAT',
    fotos: 1,
    mostrarNoMapa: true,
  },
  {
    id: 'necessidade-demo-1',
    tipo: 'necessidade',
    formulario: {
      categoriaId: 'alimentos',
      itemId: 'cesta-basica',
      titulo: 'Cestas básicas para famílias',
      descricao: 'Precisamos de cinco cestas básicas para famílias da comunidade.',
      quantidade: '5',
      prioridade: 'MEDIA',
      recorrencia: 'PONTUAL',
      enderecoId: 'endereco-edicao-lourdes',
    },
  },
];

export function buscarPublicacaoEdicao(id: string) {
  return publicacoesEdicaoMock.find((publicacao) => publicacao.id === id);
}
