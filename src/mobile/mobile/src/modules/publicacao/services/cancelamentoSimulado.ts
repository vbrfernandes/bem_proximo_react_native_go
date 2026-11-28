
import {
  buscarMinhaPublicacao,
  minhasPublicacoesMock,
  USUARIO_FICTICIO_ID,
} from '../mocks/minhasPublicacoes.mock';

export const MOTIVOS_CANCELAMENTO = [
  'Não preciso mais dos itens',
  'Itens indisponíveis',
  'Publicação cadastrada incorretamente',
  'Mudança de planejamento',
  'Outro motivo',
];

/**
 * UI-D03 — Issue #186.
 *
 * Altera somente o status da publicação mockada.
 * Nenhuma requisição à API é realizada.
 */
export async function simularCancelarPublicacao(
  id: string,
  motivo: string | null = null,
): Promise<void> {
  await new Promise<void>((resolver) =>
    setTimeout(resolver, 650),
  );

  const publicacao = buscarMinhaPublicacao(
    id,
    USUARIO_FICTICIO_ID,
  );

  if (!publicacao) {
    throw new Error('Publicação não encontrada.');
  }

  if (publicacao.status !== 'ATIVA') {
    throw new Error(
      'Esta publicação não pode ser cancelada.',
    );
  }

  if (
    publicacao.tipo !== 'oferta' &&
    publicacao.tipo !== 'pedido' &&
    publicacao.tipo !== 'campanha'
  ) {
    throw new Error(
      'Tipo de publicação não permitido.',
    );
  }

  if (
    motivo !== null &&
    !MOTIVOS_CANCELAMENTO.includes(motivo)
  ) {
    throw new Error(
      'Motivo de cancelamento inválido.',
    );
  }

  const indice = minhasPublicacoesMock.findIndex(
    (item) =>
      item.id === id &&
      item.autorId === USUARIO_FICTICIO_ID,
  );

  if (indice < 0) {
    throw new Error('Publicação não encontrada.');
  }

  const tipo =
    publicacao.tipo === 'oferta'
      ? 'Oferta'
      : publicacao.tipo === 'pedido'
        ? 'Pedido'
        : 'Campanha';

  minhasPublicacoesMock[indice] = {
    ...publicacao,

    status: 'CANCELADA',

    motivoCancelamento: motivo,

    resumo: `${tipo} · cancelamento confirmado`,
  };
}
