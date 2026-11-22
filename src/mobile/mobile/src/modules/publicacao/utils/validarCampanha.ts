// Validação pura do formulário de campanha (#183). Não depende de React nem de API.

export type ItemCampanha = {
  itemId: string;
  quantidade: number;
};

export type RascunhoCampanha = {
  titulo: string;
  descricao: string;
  dataInicio: string; // DD/MM/AAAA, formato brasileiro
  dataFim: string; // DD/MM/AAAA, formato brasileiro
  itens: ItemCampanha[];
  formaEntregaId: string | null;
  localId: string | null;
};

export type ErrosCampanha = {
  titulo?: string;
  descricao?: string;
  periodo?: string;
  itens?: string;
  quantidades?: string;
  entrega?: string;
  local?: string;
};

export const MENSAGENS_CAMPANHA = {
  tituloObrigatorio: 'Informe um título para a campanha.',
  descricaoObrigatoria: 'Descreva o objetivo da campanha.',
  dataInvalida: 'Use a data no formato DD/MM/AAAA.',
  periodoInvertido: 'A data final deve ser igual ou posterior à data inicial.',
  itemObrigatorio: 'Selecione ao menos um item necessário.',
  quantidadeInvalida: 'A quantidade deve ser um número inteiro maior que zero.',
  entregaObrigatoria: 'Escolha a forma de entrega.',
  localObrigatorio: 'Escolha o local de coleta.',
} as const;

export const QUANTIDADE_MAXIMA = 999;

const PADRAO_DATA = /^(\d{2})\/(\d{2})\/(\d{4})$/;

/** Converte DD/MM/AAAA para AAAA-MM-DD, ou devolve null se a data não existir. */
export function dataParaIso(texto: string): string | null {
  const achado = PADRAO_DATA.exec(texto.trim());
  if (!achado) return null;
  const dia = Number(achado[1]);
  const mes = Number(achado[2]);
  const ano = Number(achado[3]);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  const valida =
    data.getUTCFullYear() === ano &&
    data.getUTCMonth() === mes - 1 &&
    data.getUTCDate() === dia;
  if (!valida) return null;
  return `${achado[3]}-${achado[2]}-${achado[1]}`;
}

export function dataValida(texto: string): boolean {
  return dataParaIso(texto) !== null;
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

  const inicioIso = dataParaIso(rascunho.dataInicio);
  const fimIso = dataParaIso(rascunho.dataFim);
  if (!inicioIso || !fimIso) {
    erros.periodo = MENSAGENS_CAMPANHA.dataInvalida;
  } else if (fimIso < inicioIso) {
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

  if (!rascunho.localId) {
    erros.local = MENSAGENS_CAMPANHA.localObrigatorio;
  }

  return erros;
}
