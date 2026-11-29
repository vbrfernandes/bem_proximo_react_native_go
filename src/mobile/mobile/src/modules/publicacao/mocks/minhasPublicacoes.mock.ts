import type { Oportunidade } from "@/modules/oportunidades/types";
import { perfilCpfMock, perfilCnpjMock } from "@/mocks/usuarios";
import type { CondicaoItem } from "@/types/api";
import { hojeIso } from "../utils/publicacao";

// Valores do enum status_publicacao do banco.
export type StatusPublicacao =
  | "ATIVA"
  | "PAUSADA"
  | "CONCLUIDA"
  | "CANCELADA"
  | "EXPIRADA";

// Abas da tela Minhas publicações.
export type SituacaoPublicacao = "ativa" | "concluida" | "cancelada";

export type InteressadoPublicacaoMock = {
  id: string;
  nome: string;
  mensagem: string;
  tempo: string;
};

export type PublicacaoPropriaMock = Omit<Oportunidade, "status" | "itens"> & {
  autorId: string;
  status: StatusPublicacao;
  resumo: string;
  quantidadeTexto: string;

  enderecoId?: string | null;
  recorrente?: boolean;
  motivoCancelamento?: string | null;

  itens: (Oportunidade["itens"][number] & {
    condicao?: CondicaoItem | null;
  })[];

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

// Período válido para a demonstração da edição de campanha.
const inicioCampanhaMock = new Date();

const fimCampanhaMock = new Date(inicioCampanhaMock);
fimCampanhaMock.setDate(fimCampanhaMock.getDate() + 30);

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
    enderecoId: "demo-lourdes",
    quantidade: 1,
    quantidadeTexto: "2 cestas básicas",
    itens: [
      {
        id: "item-01",
        nome: "Cesta básica",
        quantidade: 2,
        unidade: "unidade",
        categoria: "Alimentos",
        condicao: "NOVO",
      },
    ],
    status: "ATIVA",
    resumo: "Oferta · 2 interessados",
    criado_em: "2026-11-10T10:00:00Z",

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
    enderecoId: "demo-bh",
    recorrente: false,
    quantidade: 1,
    quantidadeTexto: "1 cesta básica necessária",
    itens: [
      {
        id: "item-02",
        nome: "Cesta básica",
        quantidade: 1,
        unidade: "unidade",
        categoria: "Alimentos",
        prioridade: "MEDIA",
      },
    ],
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
    criado_em: "2026-11-11T09:00:00Z",
  },

{
  id: "minha-campanha-01",
  autorId: USUARIO_FICTICIO_ID,
  tipo: "campanha",
  titulo: "Campanha do agasalho",

  descricao:
    "Arrecadação de agasalhos para famílias atendidas pela instituição neste inverno.",

  categoria: "Roupas",
  local: "Centro, Belo Horizonte",
  enderecoId: "demo-centro",

  campanha: {
    inicio: hojeIso(inicioCampanhaMock),
    fim: hojeIso(fimCampanhaMock),
    forma_entrega: "Retirada no ponto de coleta",
  },

  quantidade: 2,
  quantidadeTexto: "20 casacos · 12 cobertores",

  itens: [
    {
      id: "item-03",
      nome: "Casacos adultos",
      quantidade: 20,
      unidade: "unidade",
      categoria: "Roupas",
    },
    {
      id: "item-03b",
      nome: "Cobertores",
      quantidade: 12,
      unidade: "unidade",
      categoria: "Roupas",
    },
  ],

  status: "ATIVA",
  resumo: "Campanha · 2 tipos de itens",
  criado_em: "2026-11-12T14:00:00Z",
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
    enderecoId: "demo-bh",
    quantidade: 1,
    quantidadeTexto: "8 peças de roupa",
    itens: [
      {
        id: "item-04",
        condicao: "USADO_BOM_ESTADO",
        nome: "Roupa de inverno",
        quantidade: 8,
        unidade: "peça",
        categoria: "Roupas",
      },
    ],
    status: "ATIVA",
    resumo: "Oferta · entrega combinada",
    criado_em: "2026-11-13T15:00:00Z",
  },

  {
    id: "minha-oferta-03",
    autorId: USUARIO_FICTICIO_ID,
    tipo: "oferta",
    titulo: "Doação de livros",
    descricao: "Livros escolares entregues a uma instituição comunitária.",
    categoria: "Educação",
    local: "Belo Horizonte, MG",
    quantidade: 1,
    quantidadeTexto: "12 livros doados",
    itens: [
      {
        id: "item-05",
        nome: "Livro",
        quantidade: 12,
        unidade: "unidade",
        categoria: "Educação",
      },
    ],
    status: "CONCLUIDA",
    resumo: "Oferta · doação concluída",
    criado_em: "2026-11-01T11:00:00Z",
  },

  {
    id: "minha-necessidade-02",
    autorId: USUARIO_FICTICIO_ID,
    tipo: "pedido",
    titulo: "Materiais escolares",
    descricao: "Pedido cancelado de materiais escolares para estudantes.",
    categoria: "Educação",
    local: "Belo Horizonte, MG",
    quantidade: 1,
    quantidadeTexto: "20 kits escolares",
    itens: [
      {
        id: "item-06",
        nome: "Kit escolar",
        quantidade: 20,
        unidade: "unidade",
        categoria: "Educação",
      },
    ],
    status: "CANCELADA",
    motivoCancelamento: "Os kits foram doados por outra instituição.",
    resumo: "Pedido · cancelado",
    criado_em: "2026-10-28T12:00:00Z",
  },

  // Registro pertencente a OUTRO usuário.
  // Não deve aparecer na listagem nem nos detalhes.
  {
    id: "publicacao-outro-usuario",
    autorId: perfilCnpjMock.id,
    tipo: "oferta",
    titulo: "Oferta de outro usuário",
    descricao: "Esta publicação não pertence ao usuário fictício.",
    categoria: "Alimentos",
    local: "Belo Horizonte, MG",
    quantidade: 1,
    quantidadeTexto: "10 itens",
    itens: [
      {
        id: "item-07",
        nome: "Item",
        quantidade: 10,
        unidade: "unidade",
        categoria: "Alimentos",
      },
    ],
    status: "ATIVA",
    resumo: "Oferta de outro usuário",
    criado_em: "2026-11-14T10:00:00Z",
  },
];

// Relaciona cada aba ao status correspondente.
const STATUS_POR_ABA: Record<SituacaoPublicacao, StatusPublicacao> = {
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
    (publicacao) => publicacao.id === id && publicacao.autorId === usuarioId,
  );
}
