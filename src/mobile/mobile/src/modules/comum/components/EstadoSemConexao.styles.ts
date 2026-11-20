
import { StyleSheet } from 'react-native';

import { UI, spacing } from '@/styles/tokens';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: 40,
    backgroundColor: UI.background,
  },
  iconeFundo: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: '#FFF2CE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconeReserva: {
    fontSize: 34,
    fontWeight: '800',
    color: UI.teal,
  },
  titulo: {
    fontSize: 28,
    fontWeight: '800',
    color: UI.navy,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  descricao: {
    fontSize: 14,
    lineHeight: 22,
    color: UI.muted,
    textAlign: 'center',
    maxWidth: 320,
    marginTop: spacing.sm,
  },
  botaoContainer: {
    width: '100%',
    maxWidth: 420,
    marginTop: spacing.lg,
  },
  aguardando: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  aguardandoTexto: {
    fontSize: 12,
    color: UI.muted,
  },
});
