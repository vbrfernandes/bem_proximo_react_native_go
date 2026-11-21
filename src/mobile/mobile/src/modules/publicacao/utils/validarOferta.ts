// Validação pura do formulário de oferta (#182). Não depende de React nem de API.

export type ItemSelecionado = {
  itemId: string;
  quantidade: number;
};

export type RascunhoOferta = {
  descricao: string;
  categoriaId: string | null;
  itens: ItemSelecionado[];
  enderecoId: string | null;
};

export type ErrosOferta = {
  descricao?: string;
  categoria?: string;
  itens?: string;
  quantidades?: string;
  endereco?: string;
};

export const MENSAGENS_OFERTA = {
  descricaoObrigatoria: 'Descreva a oferta para quem for ajudar.',
  categoriaObrigatoria: 'Escolha uma categoria.',
  itemObrigatorio: 'Selecione ao menos um item.',
  quantidadeInvalida: 'A quantidade deve ser um número inteiro maior que zero.',
  enderecoObrigatorio: 'Escolha o endereço de retirada.',
} as const;

export const QUANTIDADE_MAXIMA = 999;

export function quantidadeValida(valor: number): boolean {
  return Number.isInteger(valor) && valor > 0 && valor <= QUANTIDADE_MAXIMA;
}

export function validarOferta(rascunho: RascunhoOferta): ErrosOferta {
  const erros: ErrosOferta = {};

  if (!rascunho.descricao.trim()) {
    erros.descricao = MENSAGENS_OFERTA.descricaoObrigatoria;
  }

  if (!rascunho.categoriaId) {
    erros.categoria = MENSAGENS_OFERTA.categoriaObrigatoria;
  }

  if (rascunho.itens.length === 0) {
    erros.itens = MENSAGENS_OFERTA.itemObrigatorio;
  } else if (rascunho.itens.some((item) => !quantidadeValida(item.quantidade))) {
    erros.quantidades = MENSAGENS_OFERTA.quantidadeInvalida;
  }

  if (!rascunho.enderecoId) {
    erros.endereco = MENSAGENS_OFERTA.enderecoObrigatorio;
  }

  return erros;
}

export function ofertaValida(rascunho: RascunhoOferta): boolean {
  return Object.keys(validarOferta(rascunho)).length === 0;
}
