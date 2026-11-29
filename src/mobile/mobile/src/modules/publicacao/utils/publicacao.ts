/**
 * Regras compartilhadas pelos formulários de necessidade, oferta e campanha
 * (#222). Os limites são os mesmos da API (docs/15, seção 6.7).
 */
import type { CondicaoItem, ItemNovaPublicacao, PrioridadeItem } from '@/types/api';

export const LIMITES = {
  tituloMin: 5,
  tituloMax: 150,
  descricaoMin: 10,
  descricaoMax: 1000,
  itemNomeMin: 2,
  itemNomeMax: 150,
  quantidadeMax: 9999,
  itensMax: 20,
  formaEntregaMax: 150,
} as const;

/** Unidades sugeridas. A API aceita qualquer texto de até 50 caracteres. */
export const UNIDADES = ['un.', 'kg', 'g', 'litro', 'pacote', 'caixa', 'peça', 'par', 'kit', 'cesta'] as const;

export const OPCOES_UNIDADE = UNIDADES.map((unidade) => ({ valor: unidade, rotulo: unidade }));

export const OPCOES_PRIORIDADE: { valor: PrioridadeItem; rotulo: string }[] = [
  { valor: 'BAIXA', rotulo: 'Baixa' },
  { valor: 'MEDIA', rotulo: 'Média' },
  { valor: 'ALTA', rotulo: 'Alta' },
  { valor: 'URGENTE', rotulo: 'Urgente' },
];

export const OPCOES_CONDICAO: { valor: CondicaoItem; rotulo: string }[] = [
  { valor: 'NOVO', rotulo: 'Novo' },
  { valor: 'SEMINOVO', rotulo: 'Seminovo' },
  { valor: 'USADO_BOM_ESTADO', rotulo: 'Usado em bom estado' },
];

export type Erros = Record<string, string>;

/** Item como está no formulário (quantidade ainda é texto). */
export interface RascunhoItem {
  /** Só para a lista do React; não vai para a API. */
  chave: string;
  categoriaId: string | null;
  nome: string;
  quantidade: string;
  unidade: string;
  condicao: CondicaoItem | null;
  prioridade?: PrioridadeItem | null;
  tamanho?: string;
}

let proximaChave = 0;

export function itemVazio(categoriaId: string | null = null): RascunhoItem {
  proximaChave += 1;
  return {
    chave: `item-${proximaChave}`,
    categoriaId,
    nome: '',
    quantidade: '',
    unidade: 'un.',
    condicao: null,
  };
}

/** Mantém só dígitos, no máximo 4. */
export function limparQuantidade(texto: string): string {
  return texto.replace(/\D/g, '').slice(0, 4);
}

export function semEspacosExtras(texto: string): string {
  return texto.trim().replace(/\s+/g, ' ');
}

export function validarTitulo(titulo: string): string | undefined {
  const texto = semEspacosExtras(titulo);
  if (!texto) return 'Informe um título.';
  if (texto.length < LIMITES.tituloMin) return `O título precisa ter pelo menos ${LIMITES.tituloMin} caracteres.`;
  if (texto.length > LIMITES.tituloMax) return `O título pode ter no máximo ${LIMITES.tituloMax} caracteres.`;
  return undefined;
}

export function validarDescricao(descricao: string): string | undefined {
  const texto = descricao.trim();
  if (!texto) return 'Escreva uma descrição.';
  if (texto.length < LIMITES.descricaoMin) return `Descreva com pelo menos ${LIMITES.descricaoMin} caracteres.`;
  if (texto.length > LIMITES.descricaoMax) return `A descrição pode ter no máximo ${LIMITES.descricaoMax} caracteres.`;
  return undefined;
}

/**
 * Valida a lista de itens. Os erros usam os mesmos nomes da API
 * (`itens[0].nome`), assim os erros do servidor caem no mesmo lugar.
 */
export function validarItens(itens: RascunhoItem[], categoriasValidas: Set<string>): Erros {
  const erros: Erros = {};
  if (itens.length === 0) {
    erros.itens = 'Adicione pelo menos um item.';
    return erros;
  }
  if (itens.length > LIMITES.itensMax) {
    erros.itens = `Adicione no máximo ${LIMITES.itensMax} itens.`;
  }

  const vistos = new Map<string, number>();
  itens.forEach((item, i) => {
    const prefixo = `itens[${i}].`;
    if (!item.categoriaId || !categoriasValidas.has(item.categoriaId)) {
      erros[prefixo + 'categoria_id'] = 'Escolha a categoria.';
    }

    const nome = semEspacosExtras(item.nome);
    if (!nome) erros[prefixo + 'nome'] = 'Informe o item.';
    else if (nome.length < LIMITES.itemNomeMin) erros[prefixo + 'nome'] = 'Nome muito curto.';
    else if (nome.length > LIMITES.itemNomeMax) erros[prefixo + 'nome'] = 'Nome muito longo.';

    const quantidade = Number(item.quantidade);
    if (!item.quantidade) erros[prefixo + 'quantidade'] = 'Informe a quantidade.';
    else if (!Number.isInteger(quantidade) || quantidade < 1) {
      erros[prefixo + 'quantidade'] = 'Use um número maior que zero.';
    } else if (quantidade > LIMITES.quantidadeMax) {
      erros[prefixo + 'quantidade'] = `Máximo ${LIMITES.quantidadeMax}.`;
    }

    if (!item.unidade.trim()) erros[prefixo + 'unidade'] = 'Escolha a unidade.';

    if (item.categoriaId && nome) {
      const chave = `${item.categoriaId}|${nome.toLowerCase()}`;
      const anterior = vistos.get(chave);
      if (anterior !== undefined) {
        erros[prefixo + 'nome'] = `Item repetido (igual ao item ${anterior + 1}).`;
      } else {
        vistos.set(chave, i);
      }
    }
  });
  return erros;
}

/** Converte os itens do formulário para o corpo da API. */
export function itensParaApi(
  itens: RascunhoItem[],
  extra: (item: RascunhoItem) => Partial<ItemNovaPublicacao> = () => ({}),
): ItemNovaPublicacao[] {
  return itens.map((item) => ({
    categoria_id: item.categoriaId ?? '',
    nome: semEspacosExtras(item.nome),
    quantidade: Number(item.quantidade),
    unidade: item.unidade.trim(),
    ...(item.tamanho ? { tamanho: item.tamanho } : {}),
    ...(item.prioridade ? { prioridade: item.prioridade } : {}),
    ...extra(item),
  }));
}

/** DD/MM/AAAA enquanto a pessoa digita. */
export function mascaraData(texto: string): string {
  const numeros = texto.replace(/\D/g, '').slice(0, 8);
  if (numeros.length <= 2) return numeros;
  if (numeros.length <= 4) return `${numeros.slice(0, 2)}/${numeros.slice(2)}`;
  return `${numeros.slice(0, 2)}/${numeros.slice(2, 4)}/${numeros.slice(4)}`;
}

/** Converte DD/MM/AAAA para AAAA-MM-DD, ou null se a data não existir. */
export function dataParaIso(texto: string): string | null {
  const achado = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto.trim());
  if (!achado) return null;
  const [, dia, mes, ano] = achado;
  const data = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));
  const valida =
    data.getUTCFullYear() === Number(ano) &&
    data.getUTCMonth() === Number(mes) - 1 &&
    data.getUTCDate() === Number(dia);
  return valida ? `${ano}-${mes}-${dia}` : null;
}

/** Hoje no formato AAAA-MM-DD, pelo relógio do aparelho. */
export function hojeIso(agora: Date = new Date()): string {
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

/** Junta erros locais com os devolvidos pela API (mesmos nomes de campo). */
export function errosDaApi(campos: Record<string, string> | undefined): Erros {
  return campos ? { ...campos } : {};
}

export function temErros(erros: Erros): boolean {
  return Object.keys(erros).length > 0;
}
