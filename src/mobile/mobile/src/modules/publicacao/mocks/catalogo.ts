/**
 * Catálogo simulado de categorias e itens (CATEGORIA e ITEM em docs/05).
 * Só para a UI-C01 (#181): a #222 troca por dados da API.
 */
import type { SymbolViewProps } from 'expo-symbols';

import type { Categoria, ItemCatalogo } from '../tipos';

export interface CategoriaComIcone extends Categoria {
  icone: SymbolViewProps['name'];
}

export const categoriasMock: CategoriaComIcone[] = [
  {
    id: 'alimentos',
    nome: 'Alimentos',
    icone: { ios: 'basket', android: 'shopping_basket', web: 'shopping_basket' },
  },
  {
    id: 'roupas',
    nome: 'Roupas',
    icone: { ios: 'tshirt', android: 'checkroom', web: 'checkroom' },
  },
  {
    id: 'higiene',
    nome: 'Higiene',
    icone: { ios: 'drop', android: 'water_drop', web: 'water_drop' },
  },
  {
    id: 'educacao',
    nome: 'Educação',
    icone: { ios: 'book', android: 'menu_book', web: 'menu_book' },
  },
  {
    id: 'brinquedos',
    nome: 'Brinquedos',
    icone: { ios: 'face.smiling', android: 'toys', web: 'toys' },
  },
  {
    id: 'outros',
    nome: 'Outros',
    icone: { ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' },
  },
];

export const itensMock: ItemCatalogo[] = [
  { id: 'cesta-basica', categoria_id: 'alimentos', nome: 'Cesta básica', unidade: 'cesta' },
  { id: 'arroz', categoria_id: 'alimentos', nome: 'Arroz', unidade: 'kg' },
  { id: 'feijao', categoria_id: 'alimentos', nome: 'Feijão', unidade: 'kg' },
  { id: 'leite', categoria_id: 'alimentos', nome: 'Leite', unidade: 'litro' },
  { id: 'nao-pereciveis', categoria_id: 'alimentos', nome: 'Alimentos não perecíveis', unidade: 'un.' },

  { id: 'agasalho', categoria_id: 'roupas', nome: 'Agasalho', unidade: 'peça' },
  { id: 'roupas-infantis', categoria_id: 'roupas', nome: 'Roupas infantis', unidade: 'peça' },
  { id: 'calcados', categoria_id: 'roupas', nome: 'Calçados', unidade: 'par' },
  { id: 'cobertor', categoria_id: 'roupas', nome: 'Cobertor', unidade: 'un.' },

  { id: 'kit-higiene', categoria_id: 'higiene', nome: 'Kit de higiene', unidade: 'kit' },
  { id: 'fraldas', categoria_id: 'higiene', nome: 'Fraldas', unidade: 'pacote' },
  { id: 'absorventes', categoria_id: 'higiene', nome: 'Absorventes', unidade: 'pacote' },
  { id: 'sabonete', categoria_id: 'higiene', nome: 'Sabonete', unidade: 'un.' },

  { id: 'material-escolar', categoria_id: 'educacao', nome: 'Material escolar', unidade: 'kit' },
  { id: 'cadernos', categoria_id: 'educacao', nome: 'Cadernos', unidade: 'un.' },
  { id: 'livros', categoria_id: 'educacao', nome: 'Livros', unidade: 'un.' },
  { id: 'mochila', categoria_id: 'educacao', nome: 'Mochila', unidade: 'un.' },

  { id: 'brinquedos', categoria_id: 'brinquedos', nome: 'Brinquedos', unidade: 'un.' },
  { id: 'jogos', categoria_id: 'brinquedos', nome: 'Jogos', unidade: 'un.' },
  { id: 'bolas', categoria_id: 'brinquedos', nome: 'Bolas', unidade: 'un.' },

  { id: 'utensilios', categoria_id: 'outros', nome: 'Utensílios de cozinha', unidade: 'un.' },
  { id: 'moveis', categoria_id: 'outros', nome: 'Móveis', unidade: 'un.' },
  { id: 'eletrodomesticos', categoria_id: 'outros', nome: 'Eletrodomésticos', unidade: 'un.' },
  { id: 'outros-itens', categoria_id: 'outros', nome: 'Outros itens', unidade: 'un.' },
];

export function buscarCategoria(id: string | null): CategoriaComIcone | undefined {
  return categoriasMock.find((categoria) => categoria.id === id);
}

export function buscarItem(id: string | null): ItemCatalogo | undefined {
  return itensMock.find((item) => item.id === id);
}

export function itensDaCategoria(categoriaId: string | null): ItemCatalogo[] {
  return itensMock.filter((item) => item.categoria_id === categoriaId);
}
