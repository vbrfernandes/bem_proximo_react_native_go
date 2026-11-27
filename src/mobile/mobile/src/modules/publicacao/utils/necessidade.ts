/**
 * Estado, validação e montagem do formulário "Preciso receber" (RF-04, #181,
 * integrado na #222). Funções puras: não dependem de tela nem de API.
 */
import type { NovaPublicacaoApi, PrioridadeItem } from "@/types/api";

import {
  LIMITES,
  semEspacosExtras,
  validarDescricao,
  validarTitulo,
  type Erros,
} from "./publicacao";

export type Recorrencia = "PONTUAL" | "RECORRENTE";

export const OPCOES_RECORRENCIA: { valor: Recorrencia; rotulo: string }[] = [
  { valor: "PONTUAL", rotulo: "Pontual" },
  { valor: "RECORRENTE", rotulo: "Recorrente" },
];

export interface FormularioNecessidade {
  categoriaId: string | null;
  /** Nome do item digitado pela pessoa (itens são livres). */
  item: string;
  titulo: string;
  descricao: string;
  /** Texto digitado; só dígitos. */
  quantidade: string;
  unidade: string;
  prioridade: PrioridadeItem | null;
  recorrencia: Recorrencia;
  /** null = sem localização (opcional). */
  enderecoId: string | null;
}

/** Campo do formulário e o nome do mesmo campo nos erros da API (docs/15, 6.7). */
export const CAMPO_API: Record<keyof FormularioNecessidade, string> = {
  categoriaId: "itens[0].categoria_id",
  item: "itens[0].nome",
  titulo: "titulo",
  descricao: "descricao",
  quantidade: "itens[0].quantidade",
  unidade: "itens[0].unidade",
  prioridade: "itens[0].prioridade",
  recorrencia: "recorrente",
  enderecoId: "endereco_id",
};

export function criarFormularioNecessidade(
  categoriaId: string | null = null,
): FormularioNecessidade {
  return {
    categoriaId,
    item: "",
    titulo: "",
    descricao: "",
    quantidade: "",
    unidade: "un.",
    prioridade: null,
    recorrencia: "PONTUAL",
    enderecoId: null,
  };
}

/**
 * Erros com os mesmos nomes da API (docs/15, seção 6.7), para os erros do
 * servidor caírem nos mesmos campos: titulo, descricao, endereco_id,
 * itens[0].categoria_id, itens[0].nome, itens[0].quantidade,
 * itens[0].unidade e itens[0].prioridade.
 */
export function validarNecessidade(
  formulario: FormularioNecessidade,
  categoriasValidas: Set<string>,
  enderecosValidos: Set<string>,
): Erros {
  const erros: Erros = {};

  if (
    !formulario.categoriaId ||
    !categoriasValidas.has(formulario.categoriaId)
  ) {
    erros["itens[0].categoria_id"] = "Escolha uma categoria.";
  }

  const item = semEspacosExtras(formulario.item);
  if (!item) erros["itens[0].nome"] = "Informe o item de que você precisa.";
  else if (item.length < LIMITES.itemNomeMin)
    erros["itens[0].nome"] = "Nome do item muito curto.";
  else if (item.length > LIMITES.itemNomeMax)
    erros["itens[0].nome"] = "Nome do item muito longo.";

  const titulo = validarTitulo(formulario.titulo);
  if (titulo) erros.titulo = titulo;
  const descricao = validarDescricao(formulario.descricao);
  if (descricao) erros.descricao = descricao;

  const quantidade = Number(formulario.quantidade);
  if (!formulario.quantidade)
    erros["itens[0].quantidade"] = "Informe a quantidade.";
  else if (!Number.isInteger(quantidade) || quantidade < 1) {
    erros["itens[0].quantidade"] = "A quantidade precisa ser maior que zero.";
  } else if (quantidade > LIMITES.quantidadeMax) {
    erros["itens[0].quantidade"] =
      `A quantidade máxima é ${LIMITES.quantidadeMax}.`;
  }

  if (!formulario.unidade.trim())
    erros["itens[0].unidade"] = "Escolha a unidade.";
  if (!formulario.prioridade)
    erros["itens[0].prioridade"] = "Escolha a urgência.";

  // Localização é opcional; só não pode apontar para um endereço que não é da conta.
  if (
    formulario.enderecoId !== null &&
    !enderecosValidos.has(formulario.enderecoId)
  ) {
    erros.endereco_id =
      "Este endereço não está mais disponível. Escolha outro.";
  }

  return erros;
}

/** Corpo do POST /publicacoes, sem o id (o hook de envio coloca). */
export function montarNecessidade(
  formulario: FormularioNecessidade,
): Omit<Extract<NovaPublicacaoApi, { tipo: "NECESSIDADE" }>, "id"> {
  if (!formulario.categoriaId || !formulario.prioridade) {
    throw new Error("Formulário de necessidade incompleto.");
  }
  return {
    tipo: "NECESSIDADE",
    titulo: semEspacosExtras(formulario.titulo),
    descricao: formulario.descricao.trim(),
    endereco_id: formulario.enderecoId,
    recorrente: formulario.recorrencia === "RECORRENTE",
    itens: [
      {
        categoria_id: formulario.categoriaId,
        nome: semEspacosExtras(formulario.item),
        quantidade: Number(formulario.quantidade),
        unidade: formulario.unidade.trim(),
        prioridade: formulario.prioridade,
      },
    ],
  };
}

/** Se a pessoa mexeu em algo além dos valores iniciais. */
export function formularioAlterado(
  atual: FormularioNecessidade,
  inicial: FormularioNecessidade,
): boolean {
  return (Object.keys(inicial) as (keyof FormularioNecessidade)[]).some(
    (campo) => atual[campo] !== inicial[campo],
  );
}
