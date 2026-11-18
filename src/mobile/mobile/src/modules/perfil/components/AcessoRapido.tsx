
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, Text } from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from './AcessoRapido.styles';

type AcessoRapidoProps = {
  titulo: string;
  icone: SymbolViewProps['name'];
  onPress: () => void;
};

export function AcessoRapido({
  titulo,
  icone,
  onPress,
}: AcessoRapidoProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.pressed,
      ]}
    >
      <SymbolView
        name={icone}
        size={23}
        tintColor={UI.teal}
      />

      <Text
        style={styles.titulo}
        numberOfLines={2}
      >
        {titulo}
      </Text>

      <SymbolView
        name={{
          ios: 'chevron.right',
          android: 'chevron_right',
          web: 'chevron_right',
        }}
        size={17}
        tintColor={UI.muted}
      />
    </Pressable>
  );
}
