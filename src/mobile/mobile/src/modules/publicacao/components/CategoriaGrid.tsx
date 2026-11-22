import { SymbolView } from 'expo-symbols';
import { Pressable, Text, View } from 'react-native';

import { UI } from '@/styles/tokens';
import type { CategoriaPublicacao } from '@/types/api';

import { iconeDaCategoria } from '../utils/iconesCategoria';
import { styles } from './CategoriaGrid.styles';

type CategoriaGridProps = {
  categorias: CategoriaPublicacao[];
  selecionada: string | null;
  /** Tocar de novo na categoria marcada desmarca. */
  onAlternar: (id: string) => void;
};

/** Grade de categorias da tela 19, em três colunas. */
export function CategoriaGrid({ categorias, selecionada, onAlternar }: CategoriaGridProps) {
  return (
    <View style={styles.grade}>
      {categorias.map((categoria) => {
        const ativa = categoria.id === selecionada;
        return (
          <Pressable
            key={categoria.id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: ativa }}
            accessibilityLabel={categoria.nome}
            onPress={() => onAlternar(categoria.id)}
            style={({ pressed }) => [
              styles.celula,
              ativa && styles.celulaAtiva,
              pressed && styles.pressionado,
            ]}
          >
            <SymbolView name={iconeDaCategoria(categoria.nome)} size={24} tintColor={UI.teal} />
            <Text style={styles.nome} numberOfLines={1}>
              {categoria.nome}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
