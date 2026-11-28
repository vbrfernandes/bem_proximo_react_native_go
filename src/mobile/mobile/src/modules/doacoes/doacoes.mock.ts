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
  combinacoesDoacoesSimuladas.set(doacaoId, { ...combinacao });
}

export function limparCombinacaoSimulada(doacaoId: string): void {
  combinacoesDoacoesSimuladas.delete(doacaoId);
}

// Guarda as mensagens de cada negociação simulada.
const mensagensDoacoesSimuladas = new Map<string, string[]>();

export function limparSimulacoesDoacoes(): void {
  doacoesSimuladas.clear();

  etapasDoacoesSimuladas.clear();

  mensagensDoacoesSimuladas.clear();

  combinacoesDoacoesSimuladas.clear();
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
  etapasDoacoesSimuladas.set(doacaoId, etapa);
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
