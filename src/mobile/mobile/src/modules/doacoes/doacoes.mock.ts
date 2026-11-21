
import {
  publicacoesMock,
  type PublicacaoMock,
} from '@/modules/explorar/explorar.mock';

// Situações provisórias da UI-E02.
// A nomenclatura final deverá ser alinhada com UI-D04 e UI-E03.
export const ETAPAS_DOACAO = [
  {
    id: 'CONTATO_INICIADO',
    titulo: 'Contato iniciado',
  },
  {
    id: 'DOACAO_CONFIRMADA',
    titulo: 'Doação confirmada',
  },
  {
    id: 'ENTREGA_EM_ANDAMENTO',
    titulo: 'Entrega em andamento',
  },
  {
    id: 'CONCLUIDA',
    titulo: 'Concluída',
  },
] as const;

export type SituacaoDoacao =
  (typeof ETAPAS_DOACAO)[number]['id'];

export interface ParticipanteDoacaoMock {
  id: string;
  nome: string;
  papel: 'Doadora' | 'Donatária';
  perfilVerificado: boolean;
}

export interface DoacaoMock {
  id: string;
  publicacao: PublicacaoMock;
  titulo: string;
  descricao: string;
  categoria: string;
  quantidade: string;
  cidadeBairro: string;
  dataCombinada: string;
  formaEntrega: string;
  participantes: ParticipanteDoacaoMock[];
}

/**
 * Constrói uma doação fictícia a partir de uma publicação.
 * Não acessa API, banco de dados ou Supabase.
 */
export function obterDoacaoMock(
  publicacaoId: string,
): DoacaoMock | null {
  const publicacao = publicacoesMock.find(
    (item) =>
      item.id === publicacaoId &&
      (item.tipo === 'pedido' || item.tipo === 'oferta'),
  );

  if (!publicacao) {
    return null;
  }

  const exemploCesta = publicacao.id === '1';

  return {
    id: `doacao-simulada-${publicacao.id}`,
    publicacao,

    titulo: exemploCesta
      ? 'Doação de cesta básica'
      : publicacao.titulo,

    descricao: exemploCesta
      ? 'Entrega combinada para apoiar uma família próxima com itens essenciais.'
      : publicacao.descricao,

    categoria: publicacao.categoria,

    quantidade: exemploCesta
      ? '1 cesta básica'
      : publicacao.quantidade,

    cidadeBairro: exemploCesta
      ? 'Glória, BH'
      : publicacao.local,

    // Dados fictícios usados na reprodução do protótipo.
    dataCombinada: '18/08/2026',
    formaEntrega: 'Entrega combinada',

    participantes: [
      {
        id: 'usuario-helena-ui-e02',
        nome: 'Helena Costa',
        papel: 'Doadora',
        perfilVerificado: true,
      },
      {
        id: 'usuario-mariana-ui-e02',
        nome: 'Mariana Souza',
        papel: 'Donatária',
        perfilVerificado: true,
      },
    ],
  };
}
