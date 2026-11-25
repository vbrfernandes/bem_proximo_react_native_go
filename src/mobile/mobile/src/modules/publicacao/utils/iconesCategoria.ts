import type { SymbolViewProps } from 'expo-symbols';

/**
 * Ícone de cada categoria fixa (migration 20261122170000_catalogo_categorias).
 * A busca é pelo nome sem acento; categoria desconhecida usa o ícone de "Outros".
 */
const ICONES: Record<string, SymbolViewProps['name']> = {
  alimentos: { ios: 'basket', android: 'shopping_basket', web: 'shopping_basket' },
  roupas: { ios: 'tshirt', android: 'checkroom', web: 'checkroom' },
  higiene: { ios: 'drop', android: 'water_drop', web: 'water_drop' },
  educacao: { ios: 'book', android: 'menu_book', web: 'menu_book' },
  brinquedos: { ios: 'face.smiling', android: 'toys', web: 'toys' },
  moveis: { ios: 'sofa', android: 'chair', web: 'chair' },
  outros: { ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' },
};

function chave(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();
}

export function iconeDaCategoria(nome: string): SymbolViewProps['name'] {
  return ICONES[chave(nome)] ?? ICONES.outros;
}
