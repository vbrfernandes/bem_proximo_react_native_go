
import type { PublicacaoMock } from "@/modules/explorar/explorar.mock";
import { perfilCpfMock, perfilCnpjMock } from "@/mocks/usuarios";

// Valores do enum status_publicacao do banco.
export type StatusPublicacao =
  | "ATIVA"
  | "PAUSADA"
  | "CONCLUIDA"
  | "CANCELADA"
  | "EXPIRADA";

// Abas da tela Minhas publicações.
export type SituacaoPublicacao =
  | "ativa"
  | "concluida"
  | "cancelada";

export type InteressadoPublicacaoMock = {
  id: string;
  nome: string;
  mensagem: string;
  tempo: string;
};

export type PublicacaoPropriaMock = Omit<
  PublicacaoMock,
  "status"
> & {
  autorId: string;
  status: StatusPublicacao;
  resumo: string;
  criadoEm: string;

  totalInteressados?: number;
  interessados?: InteressadoPublicacaoMock[];
};

// Converte o status do banco para o texto apresentado na tela.
export function rotuloStatusPublicacao(
  publicacao: Pick<PublicacaoPropriaMock, "tipo" | "status">,
): string {
  switch (publicacao.status) {
    case "ATIVA":
      if (publicacao.tipo === "pedido") return "Aberto";
      if (publicacao.tipo === "campanha") return "Aberta";
      if (publicacao.tipo === "instituicao") return "Ativa";
      return "Disponível";

    case "CONCLUIDA":
      if (publicacao.tipo === "pedido") return "Atendido";
      if (publicacao.tipo === "campanha") return "Encerrada";
      return "Concluída";

    case "CANCELADA":
      return "Cancelada";

    case "PAUSADA":
      return "Pausada";

    case "EXPIRADA":
      return "Expirada";
  }
}

// Usuário fictício usado exclusivamente na demonstração.
export const USUARIO_FICTICIO_ID = perfilCpfMock.id;

export const minhasPublicacoesMock: PublicacaoPropriaMock[] = [
  {
    id: "minha-oferta-01",
    autorId: USUARIO_FICTICIO_ID,
    tipo: "oferta",
    titulo: "Cesta básica disponível",
    descricao:
      "Cesta básica com alimentos não perecíveis disponível para doação.",
    categoria: "Alimentos",
    local: "Lourdes, BH",
    distancia: "0 km",
    quantidade: "2 cestas básicas",
    status: "ATIVA",
    resumo: "Oferta · 2 interessados",
    criadoEm: "2026-11-10T10:00:00Z",

    totalInteressados: 2,
    interessados: [
      {
        id: "interessado-01",
        nome: "Mariana Souza",
        mensagem: "Quer receber",
        tempo: "há 2 h",
      },
    ],
  },

  {
    id: "minha-necessidade-01",
    autorId: USUARIO_FICTICIO_ID,
    tipo: "pedido",
    titulo: "Preciso de cesta básica",
    descricao:
      "Solicitação de alimentos essenciais para famílias em situação de vulnerabilidade.",
    categoria: "Alimentos",
    local: "Belo Horizonte, MG",
    distancia: "0 km",
    quantidade: "1 cesta básica necessária",
    status: "ATIVA",
    resumo: "Pedido · 1 oferta de ajuda",
    totalInteressados: 1,
    interessados: [
      {
        id: "ajuda-01",
        nome: "João Pereira",
        mensagem: "Ofereceu ajuda",
        tempo: "há 1 h",
      },
    ],
    criadoEm: "2026-11-11T09:00:00Z",
  },

  {
    id: "minha-campanha-01",
    autorId: USUARIO_FICTICIO_ID,
    tipo: "campanha",
    titulo: "Campanha do agasalho",
    descricao:
      "Campanha de arrecadação de agasalhos para pessoas em situação de vulnerabilidade.",
    categoria: "Roupas",
    local: "Belo Horizonte, MG",
    distancia: "0 km",
    quantidade: "18 de 40 agasalhos",
    status: "ATIVA",
    resumo: "Campanha · 18 de 40 agasalhos",
    criadoEm: "2026-11-12T14:00:00Z",
  },

  {
    id: "minha-oferta-02",
    autorId: USUARIO_FICTICIO_ID,
    tipo: "oferta",
    titulo: "Roupas de inverno",
    descricao:
      "Roupas de inverno disponíveis para doação com entrega combinada.",
    categoria: "Roupas",
    local: "Belo Horizonte, MG",
    distancia: "0 km",
    quantidade: "8 peças de roupa",
    status: "ATIVA",
    resumo: "Oferta · entrega combinada",
    criadoEm: "2026-11-13T15:00:00Z",
  },

  {
    id: "minha-oferta-03",
    autorId: USUARIO_FICTICIO_ID,
    tipo: "oferta",
    titulo: "Doação de livros",
    descricao:
      "Livros escolares entregues a uma instituição comunitária.",
    categoria: "Educação",
    local: "Belo Horizonte, MG",
    distancia: "0 km",
    quantidade: "12 livros doados",
    status: "CONCLUIDA",
    resumo: "Oferta · doação concluída",
    criadoEm: "2026-11-01T11:00:00Z",
  },

  {
    id: "minha-necessidade-02",
    autorId: USUARIO_FICTICIO_ID,
    tipo: "pedido",
    titulo: "Materiais escolares",
    descricao:
      "Pedido cancelado de materiais escolares para estudantes.",
    categoria: "Educação",
    local: "Belo Horizonte, MG",
    distancia: "0 km",
    quantidade: "20 kits escolares",
    status: "CANCELADA",
    resumo: "Pedido · cancelado",
    criadoEm: "2026-10-28T12:00:00Z",
  },

  // Registro pertencente a OUTRO usuário.
  // Não deve aparecer na listagem nem nos detalhes.
  {
    id: "publicacao-outro-usuario",
    autorId: perfilCnpjMock.id,
    tipo: "oferta",
    titulo: "Oferta de outro usuário",
    descricao:
      "Esta publicação não pertence ao usuário fictício.",
    categoria: "Alimentos",
    local: "Belo Horizonte, MG",
    distancia: "0 km",
    quantidade: "10 itens",
    status: "ATIVA",
    resumo: "Oferta de outro usuário",
    criadoEm: "2026-11-14T10:00:00Z",
  },
];

// Relaciona cada aba ao status correspondente.
const STATUS_POR_ABA: Record<
  SituacaoPublicacao,
  StatusPublicacao
> = {
  ativa: "ATIVA",
  concluida: "CONCLUIDA",
  cancelada: "CANCELADA",
};

// Lista somente as publicações do usuário e da aba escolhida.
export function listarMinhasPublicacoes(
  situacao: SituacaoPublicacao,
  usuarioId = USUARIO_FICTICIO_ID,
): PublicacaoPropriaMock[] {
  return minhasPublicacoesMock.filter(
    (publicacao) =>
      publicacao.autorId === usuarioId &&
      publicacao.status === STATUS_POR_ABA[situacao],
  );
}

// Consulta uma publicação, verificando seu proprietário.
export function buscarMinhaPublicacao(
  id: string,
  usuarioId = USUARIO_FICTICIO_ID,
): PublicacaoPropriaMock | undefined {
  return minhasPublicacoesMock.find(
    (publicacao) =>
      publicacao.id === id &&
      publicacao.autorId === usuarioId,
  );
}
