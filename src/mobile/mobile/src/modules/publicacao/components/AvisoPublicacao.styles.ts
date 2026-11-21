import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  caixa: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    backgroundColor: UI.softBackground,
    borderRadius: radius.input,
  },
  caixaAlerta: {
    backgroundColor: '#FEF3F2',
  },
  textos: {
    flex: 1,
    gap: 3,
  },
  titulo: {
    fontSize: 15,
    fontWeight: '800',
    color: UI.navy,
  },
  texto: {
    fontSize: 13,
    lineHeight: 19,
    color: UI.muted,
  },
});
