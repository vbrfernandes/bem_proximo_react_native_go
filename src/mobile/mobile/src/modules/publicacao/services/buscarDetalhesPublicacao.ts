import {
  publicacoesMock,
  type PublicacaoMock,
} from '@/modules/explorar/explorar.mock';

import { detalhesPublicacaoMock } from '../mocks/detalhesPublicacao.mock';

export interface PublicacaoDetalhadaMock extends PublicacaoMock {
  responsavel: string;
  itens: {
    nome: string;
    quantidade: string;
  }[];
  statusDetalhe: string;
  observacoes?: string;
  campanha?: {
    objetivo: string;
    prazo: string;
    formasEntrega: string[];
    localColeta: string;
  };
}

export class DetalhesPublicacaoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DetalhesPublicacaoError';
  }
}

export async function buscarDetalhesPublicacao(
  id: string,
): Promise<PublicacaoDetalhadaMock> {
  await new Promise((resolve) => setTimeout(resolve, 500));

  const publicacao = publicacoesMock.find((item) => item.id === id);
  const detalhes = detalhesPublicacaoMock[id];

  if (!publicacao || !detalhes || publicacao.tipo === 'instituicao') {
    throw new DetalhesPublicacaoError('Esta publicação não está disponível.');
  }

  return {
    ...publicacao,
    responsavel: detalhes.responsavel,
    itens: detalhes.itens,
    statusDetalhe: detalhes.status,
    observacoes: detalhes.observacoes,
    campanha: detalhes.campanha,
  };
}
