// Histórico de acompanhamento das publicações próprias (UI-D04, #187).
// Usa só dados reais do detalhe: a API não guarda a data de cada mudança de status.

import {
  rotuloStatusPublicacao,
  type PublicacaoPropria,
} from "../services/proprias";

export type EventoHistorico = {
  rotulo: string;
  data: string | null; // ISO; null quando a data não é conhecida
};

type Dados = Pick<
  PublicacaoPropria,
  "tipo" | "status" | "criado_em" | "doacoesEmAndamento" | "atualizadoEm" | "campanha"
>;

/**
 * "Publicada" na data de criação e, se a situação já mudou, a situação atual.
 * Concluída/cancelada usam atualizado_em (a publicação não é mais editada depois disso);
 * expirada usa o fim da campanha; em andamento fica sem data.
 */
export function historicoPublicacao(publicacao: Dados): EventoHistorico[] {
  const eventos: EventoHistorico[] = [
    { rotulo: "Publicada", data: publicacao.criado_em },
  ];

  if (publicacao.status === "ATIVA") {
    if (publicacao.doacoesEmAndamento && publicacao.tipo !== "campanha") {
      eventos.push({ rotulo: rotuloStatusPublicacao(publicacao), data: null });
    }
    return eventos;
  }

  const data =
    publicacao.status === "EXPIRADA"
      ? publicacao.campanha?.fim || null
      : publicacao.atualizadoEm ?? null;

  eventos.push({ rotulo: rotuloStatusPublicacao(publicacao), data });
  return eventos;
}

/** Converte data ISO (AAAA-MM-DD...) para DD/MM/AAAA. */
export function formatarDataHistorico(data: string | null): string {
  if (!data) return "Situação atual";
  const [ano, mes, dia] = data.slice(0, 10).split("-");
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : data;
}
