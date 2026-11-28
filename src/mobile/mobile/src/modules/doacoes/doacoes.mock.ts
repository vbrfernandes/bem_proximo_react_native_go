import { useSyncExternalStore } from 'react';
import {
  publicacoesMock,
  type PublicacaoMock,
} from "@/modules/explorar/explorar.mock";

import type { Oportunidade } from "@/modules/oportunidades/types";
import type { StatusDoacao } from "@/types/api";

// Situações provisórias da UI-E02.
// A nomenclatura final deverá ser alinhada com UI-D04 e UI-E03.
// Etapas visuais da UI-E02 relacionadas aos
// estados oficiais de uma doação.
export const ETAPAS_DOACAO = [
  {
    id: "CONTATO_INICIADO",
    titulo: "Contato iniciado",
    rotuloSituacao: "Contato iniciado",
    status: "EM_NEGOCIACAO",
  },
  {
    id: "DOACAO_CONFIRMADA",
    titulo: "Doação confirmada",
    rotuloSituacao: "Doação confirmada",
    status: "AGUARDANDO_ENTREGA",
  },
  {
    id: "ENTREGA_EM_ANDAMENTO",
    titulo: "Entrega em andamento",
    rotuloSituacao: "Em andamento",
    status: "AGUARDANDO_ENTREGA",
  },
  {
    id: "CONCLUIDA",
    titulo: "Concluída",
    rotuloSituacao: "Concluída",
    status: "CONCLUIDA",
  },
] as const satisfies readonly {
  id: string;
  titulo: string;
  rotuloSituacao: string;
  status: StatusDoacao;
}[];

// Identificador da etapa visual.
export type EtapaDoacao = (typeof ETAPAS_DOACAO)[number]["id"];

// Situação da doação conforme o contrato compartilhado.
export type SituacaoDoacao = StatusDoacao;

export interface ParticipanteDoacaoMock {
  id: string;
  nome: string;
  papel: "Doadora" | "Donatária";
  perfilVerificado: boolean;
}

export interface DoacaoMock {
  id: string;
  publicacao: Pick<
    PublicacaoMock,
    | "id"
    | "tipo"
    | "titulo"
    | "descricao"
    | "categoria"
    | "local"
    | "quantidade"
  >;
  titulo: string;
  descricao: string;
  categoria: string;
  quantidade: string;
  cidadeBairro: string;
  dataCombinada: string;
  formaEntrega: string;
  participantes: ParticipanteDoacaoMock[];
}
// Identifica um registro simulado dentro da conta autenticada.
export function chaveSimulacao(usuarioId: string, registroId: string): string {
  return JSON.stringify([usuarioId, registroId]);
}

// Armazenamento temporário das negociações simuladas.
// Não realiza nenhuma persistência no backend.
const doacoesSimuladas = new Map<string, DoacaoMock>();

// Guarda a etapa atual de cada negociação simulada.
const etapasDoacoesSimuladas = new Map<string, number>();

export type FormaEntregaSimulada = "Retirada combinada" | "Entrega combinada";

export interface CombinacaoEntregaSimulada {
  formaEntrega: FormaEntregaSimulada;
  dataCombinada: string;
}

const combinacoesDoacoesSimuladas = new Map<
  string,
  CombinacaoEntregaSimulada
>();

export function obterCombinacaoSimulada(
  doacaoId: string,
): CombinacaoEntregaSimulada | null {
  return combinacoesDoacoesSimuladas.get(doacaoId) ?? null;
}

export function salvarCombinacaoSimulada(
  doacaoId: string,
  combinacao: CombinacaoEntregaSimulada,
): void {
  if (doacaoFinalizada(doacaoId)) return;
  combinacoesDoacoesSimuladas.set(doacaoId, { ...combinacao });
  notificarHistorico();
}

export function limparCombinacaoSimulada(doacaoId: string): void {
  if (doacaoFinalizada(doacaoId)) return;
  combinacoesDoacoesSimuladas.delete(doacaoId);
  notificarHistorico();
}

// Guarda as mensagens de cada negociação simulada.
const mensagensDoacoesSimuladas = new Map<string, string[]>();

export function limparSimulacoesDoacoes(): void {
  doacoesSimuladas.clear();

  etapasDoacoesSimuladas.clear();

  mensagensDoacoesSimuladas.clear();

  combinacoesDoacoesSimuladas.clear();
  iniciadas.clear();
  confirmacoes.clear();
  observacoes.clear();
  notificarHistorico();
}

export function obterMensagensSimuladas(doacaoId: string): string[] {
  return [...(mensagensDoacoesSimuladas.get(doacaoId) ?? [])];
}

export function adicionarMensagemSimulada(
  doacaoId: string,
  mensagem: string,
): string[] {
  const texto = mensagem.trim();

  const mensagens = obterMensagensSimuladas(doacaoId);

  if (!texto) {
    return mensagens;
  }

  const atualizadas = [...mensagens, texto];

  mensagensDoacoesSimuladas.set(doacaoId, atualizadas);

  return [...atualizadas];
}

export function limparMensagensSimuladas(doacaoId: string): void {
  mensagensDoacoesSimuladas.delete(doacaoId);
}

export function obterEtapaSimulada(doacaoId: string): number {
  return etapasDoacoesSimuladas.get(doacaoId) ?? 0;
}

export function salvarEtapaSimulada(doacaoId: string, etapa: number): void {
  if (confirmacoes.has(doacaoId)) return;
  etapasDoacoesSimuladas.set(doacaoId, etapa);
  notificarHistorico();
}

export function prepararDoacaoSimulada(
  oportunidade: Oportunidade,
  usuarioId: string,
): DoacaoMock | null {
  if (oportunidade.tipo !== "pedido" && oportunidade.tipo !== "oferta") {
    return null;
  }

  const tipo = oportunidade.tipo;

  const quantidade =
    oportunidade.itens.length > 0
      ? oportunidade.itens
          .map((item) => `${item.quantidade} ${item.unidade} - ${item.nome}`)
          .join("\n")
      : "Quantidade não informada";

  const autor = oportunidade.autor_publico || "Participante da publicação";

  const participanteAtual = {
    id: "participante-atual-simulado",
    nome: "Você (simulação)",
    perfilVerificado: false,
  };

  const participantePublicacao = {
    id: `autor-simulado-${oportunidade.id}`,
    nome: autor,
    perfilVerificado: false,
  };

  const participantes: ParticipanteDoacaoMock[] =
    tipo === "pedido"
      ? [
          {
            ...participanteAtual,
            papel: "Doadora",
          },
          {
            ...participantePublicacao,
            papel: "Donatária",
          },
        ]
      : [
          {
            ...participantePublicacao,
            papel: "Doadora",
          },
          {
            ...participanteAtual,
            papel: "Donatária",
          },
        ];

  const doacao: DoacaoMock = {
    id: `doacao-simulada-${oportunidade.id}`,

    publicacao: {
      id: oportunidade.id,
      tipo,
      titulo: oportunidade.titulo,
      descricao: oportunidade.descricao,
      categoria: oportunidade.categoria,
      local: oportunidade.local,
      quantidade,
    },

    titulo: oportunidade.titulo,

    descricao: oportunidade.descricao || "Descrição não informada.",

    categoria: oportunidade.categoria || "Não informada",

    quantidade,

    cidadeBairro: oportunidade.local || "Não informada",

    dataCombinada: "A combinar",

    formaEntrega: "A combinar",

    participantes,
  };

  doacoesSimuladas.set(chaveSimulacao(usuarioId, oportunidade.id), doacao);
  notificarHistorico();

  return doacao;
}

export function obterDoacaoMock(
  publicacaoId: string,
  usuarioId: string,
): DoacaoMock | null {
  const doacaoArmazenada = doacoesSimuladas.get(
    chaveSimulacao(usuarioId, publicacaoId),
  );

  if (doacaoArmazenada) {
    return doacaoArmazenada;
  }

  const publicacao = publicacoesMock.find(
    (item) =>
      item.id === publicacaoId &&
      (item.tipo === "pedido" || item.tipo === "oferta"),
  );

  if (!publicacao) {
    return null;
  }

  const exemploCesta = publicacao.id === "1";

  return {
    id: `doacao-simulada-${publicacao.id}`,
    publicacao,

    titulo: exemploCesta ? "Doação de cesta básica" : publicacao.titulo,

    descricao: exemploCesta
      ? "Entrega combinada para apoiar uma família próxima com itens essenciais."
      : publicacao.descricao,

    categoria: publicacao.categoria,

    quantidade: exemploCesta ? "1 cesta básica" : publicacao.quantidade,

    cidadeBairro: exemploCesta ? "Glória, BH" : publicacao.local,

    // Dados fictícios usados na reprodução do protótipo.
    dataCombinada: "18/08/2026",
    formaEntrega: "Entrega combinada",

    participantes: [
      {
        id: "usuario-helena-ui-e02",
        nome: "Helena Costa",
        papel: "Doadora",
        perfilVerificado: true,
      },
      {
        id: "usuario-mariana-ui-e02",
        nome: "Mariana Souza",
        papel: "Donatária",
        perfilVerificado: true,
      },
    ],
  };
}

export type { StatusDoacao } from '@/types/api';

// O histórico projeta as mesmas negociações, etapas e combinações de entrega.
// As amostras fictícias mantêm disponíveis as telas de demonstração anteriores.
export type DoacaoHistorico = {
  id: string; titulo: string; participante: string; quantidade: string;
  data: string; local: string; direcao: 'realizada' | 'recebida';
  situacao: StatusDoacao; observacao?: string;
  publicacao: { id: string; titulo: string; tipo: 'pedido' | 'oferta' };
};
export const doacaoConcluidaSimulada = {
  id: 'doacao-teste-concluida', titulo: 'Doação de cesta básica',
  participante: 'Helena Costa', situacao: 'concluida',
} as const;
const exemplos: readonly DoacaoHistorico[] = [
  { id: 'doacao-teste-cesta', titulo: 'Doação de cesta básica', participante: 'Mariana Souza', quantidade: '1 cesta básica', data: '18/08/2026', local: 'Glória, BH', direcao: 'realizada', situacao: 'AGUARDANDO_CONFIRMACAO', publicacao: { id: 'publicacao-teste-cesta', titulo: 'Pedido de cesta básica', tipo: 'pedido' } },
  { id: 'doacao-teste-roupas', titulo: 'Roupas de inverno', participante: 'Helena Costa', quantidade: '3 peças', data: '20/08/2026', local: 'Savassi', direcao: 'recebida', situacao: 'AGUARDANDO_ENTREGA', publicacao: { id: 'publicacao-teste-roupas', titulo: 'Oferta de roupas de inverno', tipo: 'oferta' } },
  { ...doacaoConcluidaSimulada, quantidade: '1 cesta básica', data: '12/08/2026', local: 'Lourdes, BH', direcao: 'realizada', situacao: 'CONCLUIDA', publicacao: { id: 'publicacao-teste-concluida', titulo: 'Pedido de cesta básica', tipo: 'pedido' } },
];
const iniciadas = new Map<string, Set<string>>();
const confirmacoes = new Map<string, StatusDoacao>();
const observacoes = new Map<string, string>();
const ouvintesHistorico = new Set<() => void>();
const snapshots = new Map<string, readonly DoacaoHistorico[]>();
const vazio: readonly DoacaoHistorico[] = [];

function notificarHistorico() {
  snapshots.clear();
  ouvintesHistorico.forEach((ouvinte) => ouvinte());
}
function subscribeHistorico(ouvinte: () => void) {
  ouvintesHistorico.add(ouvinte);
  return () => { ouvintesHistorico.delete(ouvinte); };
}
export function registrarInicioDoacao(usuarioId: string, doacao: DoacaoMock) {
  const registros = iniciadas.get(usuarioId) ?? new Set<string>();
  doacoesSimuladas.set(chaveSimulacao(usuarioId, doacao.publicacao.id), doacao);
  registros.add(doacao.publicacao.id);
  iniciadas.set(usuarioId, registros);
  notificarHistorico();
}
export function doacaoFinalizada(chave: string): boolean {
  const status = obterSituacaoSimulada(chave);
  return status === 'CONCLUIDA' || status === 'CANCELADA';
}

export function obterSituacaoSimulada(chave: string): StatusDoacao {
  const confirmacao = confirmacoes.get(chave);
  if (confirmacao) return confirmacao;
  const etapa = obterEtapaSimulada(chave);
  if (etapa >= 2) return 'AGUARDANDO_CONFIRMACAO';
  return etapa === 1 ? 'AGUARDANDO_ENTREGA' : 'EM_NEGOCIACAO';
}
export function consultarHistorico(usuario: string | undefined): readonly DoacaoHistorico[] {
  if (!usuario) return vazio;
  const cache = snapshots.get(usuario);
  if (cache) return cache;
  const registros: DoacaoHistorico[] = [];
  for (const publicacaoId of iniciadas.get(usuario) ?? []) {
    const d = doacoesSimuladas.get(chaveSimulacao(usuario, publicacaoId));
    if (!d || (d.publicacao.tipo !== 'pedido' && d.publicacao.tipo !== 'oferta')) continue;
    const chave = chaveSimulacao(usuario, d.id);
    const realizada = d.publicacao.tipo === 'pedido';
    const outro = d.participantes.find((p) => p.papel === (realizada ? 'Donatária' : 'Doadora'));
    registros.push({
      id: d.id, titulo: d.titulo, participante: outro?.nome ?? 'Participante da publicação',
      quantidade: d.quantidade, data: obterCombinacaoSimulada(chave)?.dataCombinada ?? d.dataCombinada,
      local: d.cidadeBairro, direcao: realizada ? 'realizada' : 'recebida',
      situacao: obterSituacaoSimulada(chave), observacao: observacoes.get(chave),
      publicacao: { id: d.publicacao.id, titulo: d.publicacao.titulo, tipo: d.publicacao.tipo },
    });
  }
  const resultado = [...registros, ...exemplos.map((d) => {
    const chave = chaveSimulacao(usuario, d.id);
    return { ...d, situacao: confirmacoes.get(chave) ?? d.situacao, observacao: observacoes.get(chave) };
  })];
  snapshots.set(usuario, resultado);
  return resultado;
}
export function useDoacoesSimuladas(usuario: string | undefined) {
  return useSyncExternalStore(subscribeHistorico, () => consultarHistorico(usuario), () => consultarHistorico(usuario));
}
export function confirmarDoacaoSimulada(usuario: string, id: string, situacao: StatusDoacao, observacao: string) {
  const atual = consultarHistorico(usuario).find((d) => d.id === id);
  if (!atual || atual.situacao === 'CONCLUIDA' || atual.situacao === 'CANCELADA') return false;
  if (situacao !== 'CONCLUIDA' && situacao !== 'AGUARDANDO_ENTREGA' && situacao !== 'CANCELADA') return false;
  const chave = chaveSimulacao(usuario, id);
  observacoes.set(chave, observacao);
  if (situacao === 'AGUARDANDO_ENTREGA' && iniciadas.get(usuario)?.has(atual.publicacao.id)) {
    etapasDoacoesSimuladas.set(chave, 1);
  } else {
    confirmacoes.set(chave, situacao);
    if (situacao === 'CONCLUIDA') etapasDoacoesSimuladas.set(chave, 3);
  }
  notificarHistorico();
  return true;
}
export function rotuloSituacao(status: StatusDoacao): string {
  switch (status) {
    case 'CONCLUIDA': return 'Concluída';
    case 'CANCELADA': return 'Cancelada';
    case 'EM_NEGOCIACAO': return 'Em negociação';
    case 'AGUARDANDO_ENTREGA': return 'Aguardando entrega';
    case 'AGUARDANDO_CONFIRMACAO': return 'Aguardando confirmação';
  }
}

export function situacaoEtapaDoacao(status: StatusDoacao, etapaAtual: number, indice: number): string {
  if (status === 'CONCLUIDA' || indice < etapaAtual) return 'Concluído';
  if (status === 'CANCELADA') return 'Cancelado';
  return indice === etapaAtual ? 'Em andamento' : 'Pendente';
}
