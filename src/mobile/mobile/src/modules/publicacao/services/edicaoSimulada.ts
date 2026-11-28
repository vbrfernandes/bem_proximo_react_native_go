import type { NovaPublicacaoApi } from "@/types/api";

import {
  buscarMinhaPublicacao,
  minhasPublicacoesMock,
  USUARIO_FICTICIO_ID,
  type PublicacaoPropriaMock,
} from "../mocks/minhasPublicacoes.mock";

import {
  categoriasEdicaoMock,
  enderecosEdicaoMock,
} from "../mocks/dadosEdicao.mock";

export type DadosEdicao =
  | Omit<Extract<NovaPublicacaoApi, { tipo: "OFERTA" }>, "id">
  | Omit<Extract<NovaPublicacaoApi, { tipo: "NECESSIDADE" }>, "id">
  | Omit<Extract<NovaPublicacaoApi, { tipo: "CAMPANHA" }>, "id">;

/**
 * UI-D02 (#185).
 *
 * Atualiza somente os mocks em memória.
 * Não executa PATCH, POST, fetch ou Supabase.
 */
export async function simularSalvarEdicao(
  id: string,
  dados: DadosEdicao,
  falhar = false,
): Promise<void> {
  await new Promise<void>((resolver) => setTimeout(resolver, 650));

  if (falhar) {
    throw new Error("Falha simulada no salvamento.");
  }

  const publicacao = buscarMinhaPublicacao(id, USUARIO_FICTICIO_ID);

  if (!publicacao || publicacao.status !== "ATIVA") {
    throw new Error("Publicação não editável.");
  }

  const tipoEsperado =
    dados.tipo === "OFERTA"
      ? "oferta"
      : dados.tipo === "CAMPANHA"
        ? "campanha"
        : "pedido";

  if (publicacao.tipo !== tipoEsperado) {
    throw new Error("Tipo de publicação incompatível.");
  }

  const endereco = enderecosEdicaoMock.find(
    (item) => item.id === dados.endereco_id,
  );

  if (dados.endereco_id !== null && !endereco) {
    throw new Error("Endereço simulado inválido.");
  }

  const itens: PublicacaoPropriaMock["itens"] = dados.itens.map(
    (item, indice) => {
      const categoria = categoriasEdicaoMock.find(
        (categoria) => categoria.id === item.categoria_id,
      );

      if (!categoria) {
        throw new Error("Categoria simulada inválida.");
      }

      return {
        id: `${id}-item-${indice + 1}`,
        nome: item.nome,
        quantidade: item.quantidade,
        unidade: item.unidade,
        categoria: categoria.nome,
        prioridade: item.prioridade ?? null,
        condicao: item.condicao ?? null,
      };
    },
  );

  const atualizada: PublicacaoPropriaMock = {
    ...publicacao,

    titulo: dados.titulo,
    descricao: dados.descricao,

    itens,
    quantidade: itens.length,

    categoria: itens[0]?.categoria ?? publicacao.categoria,

    quantidadeTexto: itens
      .map((item) => `${item.quantidade} ${item.unidade} de ${item.nome}`)
      .join(" · "),

    enderecoId: dados.endereco_id,

    local: endereco
      ? [endereco.bairro, endereco.cidade].filter(Boolean).join(", ")
      : "Sem localização",

    prioridade:
      dados.tipo === "NECESSIDADE"
        ? (dados.itens[0]?.prioridade ?? null)
        : publicacao.prioridade,

    recorrente:
      dados.tipo === "NECESSIDADE" ? dados.recorrente : publicacao.recorrente,

    ...(dados.tipo === "CAMPANHA"
      ? {
          campanha: {
            inicio: dados.inicio,
            fim: dados.fim,
            forma_entrega: dados.forma_entrega,
          },

          resumo: `Campanha · ${itens.length} ${
            itens.length === 1 ? "tipo de item" : "tipos de itens"
          }`,
        }
      : {}),
  };

  const indice = minhasPublicacoesMock.findIndex(
    (item) => item.id === id && item.autorId === USUARIO_FICTICIO_ID,
  );

  if (indice < 0) {
    throw new Error("Publicação não encontrada.");
  }

  minhasPublicacoesMock[indice] = atualizada;
}
