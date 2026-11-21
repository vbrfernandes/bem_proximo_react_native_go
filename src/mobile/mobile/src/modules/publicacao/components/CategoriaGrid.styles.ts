import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  grade: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  celula: {
    // Três por linha, contando os espaços entre as células.
    width: '31%',
    flexGrow: 1,
    minHeight: 84,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 6,
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.input,
  },
  celulaAtiva: {
    backgroundColor: '#FFF4D6',
    borderColor: UI.orange,
  },
  nome: {
    fontSize: 13,
    fontWeight: '700',
    color: UI.navy,
  },
  pressionado: {
    opacity: 0.75,
  },
});
