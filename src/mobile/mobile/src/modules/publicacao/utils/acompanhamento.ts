// Acompanhamento de publicações próprias (UI-D04, #187).
// Os dados simulados ficam em acompanhamento.mock.json. Nenhum status real é alterado.

import type { StatusDoacao } from '@/types/api';

import dados from '../mocks/acompanhamento.mock.json';
import {
  rotuloStatusPublicacao,
  type PublicacaoPropriaMock,
} from '../mocks/minhasPublicacoes.mock';

export type EventoHistorico = {
  rotulo: string;
  data: string; // AAAA-MM-DD
};

export const ROTULO_EM_ANDAMENTO = 'Em andamento';

// Estados da doação que indicam uma entrega ainda não concluída.
const DOACAO_EM_CURSO: StatusDoacao[] = [
  'EM_NEGOCIACAO',
  'AGUARDANDO_ENTREGA',
  'AGUARDANDO_CONFIRMACAO',
];

const doacaoAtual = dados.doacaoAtual as Record<string, StatusDoacao | undefined>;
const historico = dados.historico as Record<string, EventoHistorico[] | undefined>;

/**
 * Situação exibida para o usuário. Uma publicação ativa com doação em curso
 * aparece como "Em andamento". Campanhas não têm essa etapa: só Aberta e Encerrada.
 */
export function situacaoPublicacao(
  publicacao: Pick<PublicacaoPropriaMock, 'id' | 'tipo' | 'status'>,
): string {
  const status = doacaoAtual[publicacao.id];
  if (
    publicacao.status === 'ATIVA' &&
    publicacao.tipo !== 'campanha' &&
    status !== undefined &&
    DOACAO_EM_CURSO.includes(status)
  ) {
    return ROTULO_EM_ANDAMENTO;
  }
  return rotuloStatusPublicacao(publicacao);
}

/**
 * Histórico de status em ordem cronológica. O primeiro evento ("Publicada")
 * vem do criado_em da própria publicação; o JSON guarda só as mudanças depois dele.
 */
export function historicoPublicacao(
  publicacao: Pick<PublicacaoPropriaMock, 'id' | 'criado_em'>,
): EventoHistorico[] {
  const criacao = publicacao.criado_em.slice(0, 10);
  const mudancas = (historico[publicacao.id] ?? [])
    .filter((evento) => evento.data >= criacao)
    .sort((a, b) => a.data.localeCompare(b.data));
  return criacao ? [{ rotulo: 'Publicada', data: criacao }, ...mudancas] : mudancas;
}

/** Converte AAAA-MM-DD para DD/MM/AAAA. */
export function formatarDataHistorico(data: string): string {
  const [ano, mes, dia] = data.split('-');
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : data;
}
