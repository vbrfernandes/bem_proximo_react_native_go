// Dados simulados da campanha (#183), carregados de campanha.mock.json.
// Não representam o catálogo final: itens e formas de entrega devem ser confirmados com a equipe.

import dados from './campanha.mock.json';

export type ItemCampanhaMock = {
  id: string;
  nome: string;
};

export type FormaEntregaMock = {
  id: string;
  rotulo: string;
};

export const itensCampanhaMock: ItemCampanhaMock[] = dados.itens;
export const formasEntregaMock: FormaEntregaMock[] = dados.formasEntrega;
