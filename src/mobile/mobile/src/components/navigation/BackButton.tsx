import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { UI } from '@/styles/tokens';
import { navigationMetrics } from '@/styles/navigation';

type Props = {
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

/** A tela mantém a política de retorno (origem, descarte e operação em curso). */
export function BackButton({ onPress, disabled = false, accessibilityLabel = 'Voltar' }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      hitSlop={4}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <SymbolView
        name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
        size={22}
        tintColor={UI.navy}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: navigationMetrics.actionSize,
    height: navigationMetrics.actionSize,
    borderRadius: navigationMetrics.actionSize / 2,
    borderWidth: 1,
    borderColor: UI.border,
    backgroundColor: UI.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.5 },
});
