/**
 * Navegação do fluxo C · Publicar (telas 19 a 23).
 */
import { router } from "expo-router";

import type { EnderecoUsuario, PublicacaoApi } from "@/types/api";

import type { TipoPublicacao } from "./tipos";
import { OPCOES_PRIORIDADE } from "./utils/publicacao";

/** Tela 20 (necessidade), 21 (oferta) ou 22 (campanha), já com a categoria escolhida na 19. */
export function abrirFormulario(
  tipo: TipoPublicacao,
  categoriaId: string | null,
) {
  const params: Record<string, string> = categoriaId
    ? { categoria: categoriaId }
    : {};
  if (tipo === "necessidade")
    router.push({ pathname: "/publicar/necessidade", params });
  else if (tipo === "oferta")
    router.push({ pathname: "/publicacao/oferta", params });
  else router.push({ pathname: "/publicacao/campanha", params });
}

const TIPO_DA_API: Record<PublicacaoApi["tipo"], TipoPublicacao> = {
  NECESSIDADE: "necessidade",
  OFERTA: "oferta",
  CAMPANHA: "campanha",
};

function dataBr(iso: string | undefined): string {
  if (!iso) return "";
  const [ano, mes, dia] = iso.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

/** Linhas do resumo mostrado na tela 23 a partir do que a API gravou. */
export function resumoDaPublicacao(
  pub: PublicacaoApi,
  enderecos: EnderecoUsuario[],
): string[] {
  const linhas: string[] = [];
  const itens = pub.itens
    .map((item) => `${item.quantidade} ${item.unidade} de ${item.nome}`)
    .join(", ");
  linhas.push(`Itens: ${itens}`);

  if (pub.tipo === "NECESSIDADE") {
    const prioridade = pub.itens.find((item) => item.prioridade)?.prioridade;
    const rotulo = OPCOES_PRIORIDADE.find(
      (opcao) => opcao.valor === prioridade,
    )?.rotulo;
    if (rotulo) linhas.push(`Urgência: ${rotulo}`);
    linhas.push(`Recorrência: ${pub.recorrente ? "Recorrente" : "Pontual"}`);
  }
  if (pub.tipo === "CAMPANHA") {
    linhas.push(`Período: ${dataBr(pub.inicio)} a ${dataBr(pub.fim)}`);
    if (pub.forma_entrega) linhas.push(`Entrega: ${pub.forma_entrega}`);
  }

  const endereco = enderecos.find((e) => e.id === pub.endereco_id);
  linhas.push(
    endereco
      ? `Local: ${[endereco.bairro, endereco.cidade].filter(Boolean).join(", ")}`
      : "Local: sem localização (não aparece no mapa)",
  );
  if (Array.isArray(pub.fotos)) {
    linhas.push(`Fotos salvas: ${pub.fotos.length}`);
  }
  return linhas;
}

/**
 * Tela 23 (Publicação enviada). Substitui o formulário, para o voltar não
 * reabrir uma publicação já enviada.
 */
export function irParaConfirmacao(
  pub: PublicacaoApi,
  enderecos: EnderecoUsuario[],
) {
  router.replace({
    pathname: "/publicacao/confirmacao",
    params: {
      tipo: TIPO_DA_API[pub.tipo],
      titulo: pub.titulo,
      resumo: JSON.stringify(resumoDaPublicacao(pub, enderecos)),
    },
  });
}

export function sairDoFluxo() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/principal");
  }
}
