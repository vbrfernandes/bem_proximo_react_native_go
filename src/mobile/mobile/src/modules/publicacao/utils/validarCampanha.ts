// Validação pura do formulário de campanha (#183). Não depende de React nem de API.

export type ItemCampanha = {
  itemId: string;
  quantidade: number;
};

export type RascunhoCampanha = {
  titulo: string;
  descricao: string;
  dataInicio: string; // AAAA-MM-DD
  dataFim: string; // AAAA-MM-DD
  itens: ItemCampanha[];
  formaEntregaId: string | null;
};

export type ErrosCampanha = {
  titulo?: string;
  descricao?: string;
  periodo?: string;
  itens?: string;
  quantidades?: string;
  entrega?: string;
};

export const MENSAGENS_CAMPANHA = {
  tituloObrigatorio: 'Informe um título para a campanha.',
  descricaoObrigatoria: 'Descreva o objetivo da campanha.',
  dataInvalida: 'Use a data no formato AAAA-MM-DD.',
  periodoInvertido: 'A data final deve ser igual ou posterior à data inicial.',
  itemObrigatorio: 'Selecione ao menos um item necessário.',
  quantidadeInvalida: 'A quantidade deve ser um número inteiro maior que zero.',
  entregaObrigatoria: 'Escolha a forma de entrega.',
} as const;

export const QUANTIDADE_MAXIMA = 999;

const PADRAO_DATA = /^\d{4}-\d{2}-\d{2}$/;

export function dataValida(texto: string): boolean {
  if (!PADRAO_DATA.test(texto)) return false;
  const [ano, mes, dia] = texto.split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  return (
    data.getUTCFullYear() === ano &&
    data.getUTCMonth() === mes - 1 &&
    data.getUTCDate() === dia
  );
}

export function quantidadeValida(valor: number): boolean {
  return Number.isInteger(valor) && valor > 0 && valor <= QUANTIDADE_MAXIMA;
}

export function validarCampanha(rascunho: RascunhoCampanha): ErrosCampanha {
  const erros: ErrosCampanha = {};

  if (!rascunho.titulo.trim()) {
    erros.titulo = MENSAGENS_CAMPANHA.tituloObrigatorio;
  }

  if (!rascunho.descricao.trim()) {
    erros.descricao = MENSAGENS_CAMPANHA.descricaoObrigatoria;
  }

  if (!dataValida(rascunho.dataInicio) || !dataValida(rascunho.dataFim)) {
    erros.periodo = MENSAGENS_CAMPANHA.dataInvalida;
  } else if (rascunho.dataFim < rascunho.dataInicio) {
    // Comparação de texto AAAA-MM-DD é equivalente à comparação cronológica.
    erros.periodo = MENSAGENS_CAMPANHA.periodoInvertido;
  }

  if (rascunho.itens.length === 0) {
    erros.itens = MENSAGENS_CAMPANHA.itemObrigatorio;
  } else if (rascunho.itens.some((item) => !quantidadeValida(item.quantidade))) {
    erros.quantidades = MENSAGENS_CAMPANHA.quantidadeInvalida;
  }

  if (!rascunho.formaEntregaId) {
    erros.entrega = MENSAGENS_CAMPANHA.entregaObrigatoria;
  }

  return erros;
}
