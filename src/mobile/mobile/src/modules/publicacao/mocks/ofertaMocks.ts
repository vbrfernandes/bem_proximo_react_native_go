// Dados simulados da tela de oferta (#182), carregados de oferta.mock.json.
// Não representam o catálogo final: categorias e itens devem ser confirmados
// com a equipe e com a API.

import dados from './oferta.mock.json';

export type CategoriaOferta = {
  id: string;
  nome: string;
};

export type ItemOferta = {
  id: string;
  nome: string;
  categoriaId: string;
};

export type EnderecoMock = {
  id: string;
  rotulo: string;
  linha: string;
};

export const categoriasOfertaMock: CategoriaOferta[] = dados.categorias;
export const itensOfertaMock: ItemOferta[] = dados.itens;
export const enderecosOfertaMock: EnderecoMock[] = dados.enderecos;
