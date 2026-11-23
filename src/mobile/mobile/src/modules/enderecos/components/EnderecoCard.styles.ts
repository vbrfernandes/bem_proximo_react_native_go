import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  card: {
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1.5,
    borderRadius: radius.input,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  cardSelecionado: {
    borderColor: UI.orange,
    backgroundColor: UI.softBackground,
  },
  icone: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: UI.softBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: {
    flex: 1,
    gap: 3,
  },
  selos: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 2,
  },
  selo: {
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
  seloPrincipal: {
    backgroundColor: UI.teal,
    color: UI.surface,
  },
  seloSelecionado: {
    backgroundColor: UI.orange,
    color: UI.navy,
  },
  rua: {
    fontSize: 15,
    fontWeight: '700',
    color: UI.navy,
  },
  cidade: {
    fontSize: 13,
    color: UI.muted,
  },
  pressed: {
    opacity: 0.75,
  },
});
