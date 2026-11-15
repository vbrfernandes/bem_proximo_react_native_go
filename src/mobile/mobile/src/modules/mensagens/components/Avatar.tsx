import { SymbolView } from 'expo-symbols';
import { View } from 'react-native';

import { UI } from '@/styles/tokens';

/** Círculo com ícone de pessoa, como nos wireframes 28 e 29. */
export function Avatar({ tamanho = 44 }: { tamanho?: number }) {
  return (
    <View
      style={{
        width: tamanho,
        height: tamanho,
        borderRadius: tamanho / 2,
        backgroundColor: UI.softBackground,
        borderWidth: 1,
        borderColor: UI.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <SymbolView
        name={{ ios: 'person', android: 'person', web: 'person' }}
        size={tamanho * 0.5}
        tintColor={UI.muted}
      />
    </View>
  );
}
