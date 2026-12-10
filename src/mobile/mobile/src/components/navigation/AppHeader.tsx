import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { UI } from '@/styles/tokens';
import { navigationMetrics } from '@/styles/navigation';
import { BackButton } from './BackButton';

type Props = {
  onBack?: () => void;
  backDisabled?: boolean;
  backLabel?: string;
  rightAction?: ReactNode;
};

/** Dentro da área segura da tela, fora do conteúdo rolável. Slots iguais mantêm a marca central. */
export function AppHeader({ onBack, backDisabled, backLabel, rightAction }: Props) {
  return (
    <View style={styles.header}>
      <View style={styles.slot}>
        {onBack ? <BackButton onPress={onBack} disabled={backDisabled} accessibilityLabel={backLabel} /> : null}
      </View>
      <View style={styles.brand}>
        <Image
          source={require('@/assets/images/bem_proximo_imagens/logo_bem_proximo.png')}
          resizeMode="contain"
          style={styles.logo}
          accessibilityLabel="Bem Próximo"
        />
      </View>
      <View style={styles.slot}>{rightAction}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: navigationMetrics.screenMargin,
    paddingVertical: 8,
    minHeight: navigationMetrics.headerHeight,
    backgroundColor: UI.background,
    flexShrink: 0,
  },
  slot: { width: navigationMetrics.actionSize, minHeight: navigationMetrics.actionSize, alignItems: 'center', justifyContent: 'center' },
  brand: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center' },
  logo: { width: navigationMetrics.logoWidth, maxWidth: '100%', height: navigationMetrics.logoHeight },
});
