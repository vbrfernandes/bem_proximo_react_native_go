
import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';

import { UI } from '@/styles/tokens';

import { styles } from './TipoContaCard.styles';

export type TipoConta =
  | 'pessoa-fisica'
  | 'empresa'
  | 'ong'
  | 'instituicao-religiosa';

type TipoContaCardProps = {
  tipo: TipoConta;
  titulo: string;
  descricao: string;
  onPress: () => void;
};

const ICONES: Record<
  TipoConta,
  ComponentProps<typeof SymbolView>['name']
> = {
  'pessoa-fisica': {
    ios: 'person',
    android: 'person',
    web: 'person',
  },
  empresa: {
    ios: 'bag',
    android: 'shopping_bag',
    web: 'shopping_bag',
  },
  ong: {
    ios: 'person.2',
    android: 'groups',
    web: 'groups',
  },
  'instituicao-religiosa': {
    ios: 'building.2',
    android: 'account_balance',
    web: 'account_balance',
  },
};

export function TipoContaCard({
  tipo,
  titulo,
  descricao,
  onPress,
}: TipoContaCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${titulo}. ${descricao}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.iconContainer}>
        <SymbolView
          name={ICONES[tipo]}
          size={32}
          tintColor={UI.teal}
        />
      </View>

      <View style={styles.textContainer}>
        <Text style={styles.title}>
          {titulo}
        </Text>

        <Text style={styles.description}>
          {descricao}
        </Text>
      </View>

      <View style={styles.chevronContainer}>
        <SymbolView
          name={{
            ios: 'chevron.right',
            android: 'chevron_right',
            web: 'chevron_right',
          }}
          size={23}
          tintColor={UI.muted}
        />
      </View>
    </Pressable>
  );
}
