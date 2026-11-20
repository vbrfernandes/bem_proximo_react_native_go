// Envio simulado de publicação (#182). Monta o payload que a confirmação
// compartilhada (UI-C03, #183) vai receber. Não grava nada e não chama a API.

export type PayloadPublicacaoSimulada = {
  tipo: 'oferta';
  descricao: string;
  categoriaId: string;
  itens: { itemId: string; quantidade: number }[];
  enderecoId: string;
};

export function montarPayloadOferta(
  descricao: string,
  categoriaId: string,
  itens: { itemId: string; quantidade: number }[],
  enderecoId: string,
): PayloadPublicacaoSimulada {
  return {
    tipo: 'oferta',
    descricao: descricao.trim(),
    categoriaId,
    itens,
    enderecoId,
  };
}
