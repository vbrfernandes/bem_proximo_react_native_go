// Dados simulados para a tela de oferta (#182). Não representam o catálogo
// final: categorias e itens devem ser confirmados com a equipe e com a API.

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

export const categoriasOfertaMock: CategoriaOferta[] = [
  { id: 'alimentos', nome: 'Alimentos' },
  { id: 'roupas', nome: 'Roupas' },
  { id: 'higiene', nome: 'Higiene' },
  { id: 'moveis', nome: 'Móveis' },
  { id: 'outros', nome: 'Outros' },
];

export const itensOfertaMock: ItemOferta[] = [
  { id: 'arroz', nome: 'Arroz', categoriaId: 'alimentos' },
  { id: 'feijao', nome: 'Feijão', categoriaId: 'alimentos' },
  { id: 'leite', nome: 'Leite', categoriaId: 'alimentos' },
  { id: 'camisetas', nome: 'Camisetas', categoriaId: 'roupas' },
  { id: 'calcados', nome: 'Calçados', categoriaId: 'roupas' },
  { id: 'sabonete', nome: 'Sabonete', categoriaId: 'higiene' },
  { id: 'cadeira', nome: 'Cadeira', categoriaId: 'moveis' },
];

export const enderecosOfertaMock: EnderecoMock[] = [
  { id: 'casa', rotulo: 'Casa', linha: 'Rua das Flores, 120 — Centro, Belo Horizonte' },
  { id: 'trabalho', rotulo: 'Trabalho', linha: 'Av. Afonso Pena, 1500 — Funcionários, Belo Horizonte' },
];
