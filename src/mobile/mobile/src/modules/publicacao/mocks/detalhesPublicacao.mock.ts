export interface ItemDetalheMock {
  nome: string;
  quantidade: string;
  quantidadeArrecadada?: number;
  quantidadeNecessaria?: number;
  detalhe?: string;
}

export interface DetalhePublicacaoMock {
  responsavel: string;
  itens: ItemDetalheMock[];
  status: string;
  observacoes?: string;
  campanha?: {
    objetivo: string;
    prazo: string;
    formasEntrega: string[];
    localColeta: string;
  };
}

export const detalhesPublicacaoMock: Record<string, DetalhePublicacaoMock> = {
  "pedido-1": {
    responsavel: "Associação Comunitária Esperança",
    itens: [{ nome: "Cesta básica", quantidade: "1 cesta básica" }],
    status: "Necessidade aberta",
    observacoes: "Alimentos não perecíveis para famílias.",
  },

  "pedido-2": {
    responsavel: "Mariana Oliveira",
    itens: [
      { nome: "Camisetas infantis", quantidade: "8 peças" },
      { nome: "Calças infantis", quantidade: "7 peças" },
    ],
    status: "Disponível",
    observacoes: "Roupas usadas, em bom estado de conservação.",
  },

  "pedido-3": {
    responsavel: "Instituto Educação para Todos",
    itens: [
      {
        nome: "Produtos de higiene pessoal",
        quantidade: "10 itens necessários",
      },
    ],
    status: "Necessidade aberta",
    observacoes: "Produtos de higiene pessoal.",
  },

  "pedido-4": {
    responsavel: "Participante da plataforma",
    itens: [{ nome: "Material escolar", quantidade: "12 itens necessários" }],
    status: "Necessidade aberta",
    observacoes: "Cadernos, lápis e mochilas.",
  },

  "pedido-5": {
    responsavel: "Participante da plataforma",
    itens: [{ nome: "Brinquedos", quantidade: "8 itens necessários" }],
    status: "Necessidade aberta",
    observacoes: "Brinquedos em bom estado.",
  },

  "oferta-1": {
    responsavel: "Participante da plataforma",
    itens: [{ nome: "Cesta básica", quantidade: "1 cesta básica" }],
    status: "Disponível",
    observacoes: "Alimentos disponíveis para doação.",
  },

  "oferta-2": {
    responsavel: "Participante da plataforma",
    itens: [{ nome: "Roupas de inverno", quantidade: "10 peças disponíveis" }],
    status: "Disponível",
    observacoes: "Peças em bom estado.",
  },

  "campanha-1": {
    responsavel: "Instituto Esperança",
    itens: [
      {
        nome: "Casacos adultos",
        quantidade: "20 unidades",
        quantidadeArrecadada: 8,
        quantidadeNecessaria: 20,
        detalhe: "Tamanhos M e G",
      },
      {
        nome: "Cobertores",
        quantidade: "12 unidades",
        quantidadeArrecadada: 6,
        quantidadeNecessaria: 12,
        detalhe: "Solteiro",
      },
      {
        nome: "Meias infantis",
        quantidade: "8 pares",
        quantidadeArrecadada: 4,
        quantidadeNecessaria: 8,
        detalhe: "Tamanhos 28 a 32",
      },
    ],
    status: "Em andamento",
    observacoes:
      "Campanha de arrecadação de agasalhos para pessoas em situação de vulnerabilidade.",
    campanha: {
      objetivo:
        "Arrecadar 40 agasalhos para distribuição às famílias atendidas pelo instituto.",
      prazo: "30/10/2026",
      formasEntrega: ["Retirada ou no local"],
      localColeta: "Centro, Belo Horizonte",
    },
  },
};
