import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

// Mesmo padrão visual do modal de cidade/bairro do cadastro.
export const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
    padding: 22,
  },
  card: {
    backgroundColor: UI.surface,
    borderRadius: radius.card,
    padding: 22,
    gap: 14,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: UI.navy,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: UI.muted,
  },
});
