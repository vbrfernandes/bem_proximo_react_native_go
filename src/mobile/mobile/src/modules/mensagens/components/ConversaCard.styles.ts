import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1.5,
    borderRadius: radius.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  textos: {
    flex: 1,
    gap: 2,
  },
  linhaTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nome: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: UI.navy,
  },
  horario: {
    fontSize: 12,
    color: UI.muted,
  },
  publicacao: {
    fontSize: 12,
    fontWeight: '600',
    color: UI.teal,
  },
  linhaBaixo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previa: {
    flex: 1,
    fontSize: 13,
    color: UI.muted,
  },
  previaNaoLida: {
    color: UI.navy,
    fontWeight: '600',
  },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: UI.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTexto: {
    fontSize: 12,
    fontWeight: '800',
    color: UI.navy,
  },
  pressed: {
    opacity: 0.75,
  },
});
