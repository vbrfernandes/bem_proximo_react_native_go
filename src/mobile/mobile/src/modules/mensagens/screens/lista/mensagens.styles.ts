import { StyleSheet } from 'react-native';

import { radius, spacing, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: UI.background,
  },
  cabecalho: {
    paddingHorizontal: 22,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  logo: {
    width: 140,
    height: 52,
  },
  titulo: {
    fontSize: 29,
    fontWeight: '800',
    color: UI.navy,
    marginBottom: spacing.md,
  },
  lista: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingBottom: spacing.xxl,
  },
  separador: {
    height: 10,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  estado: {
    alignItems: 'center',
    gap: 10,
    marginTop: spacing.lg,
    paddingVertical: 32,
    paddingHorizontal: 20,
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1.5,
    borderRadius: radius.card,
  },
  avisoErro: {
    color: UI.error,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  estadoForaDaLista: {
    marginHorizontal: 22,
  },
  estadoTitulo: {
    fontSize: 17,
    fontWeight: '700',
    color: UI.navy,
    textAlign: 'center',
  },
  estadoTexto: {
    fontSize: 14,
    lineHeight: 21,
    color: UI.muted,
    textAlign: 'center',
  },
  estadoAcao: {
    alignSelf: 'stretch',
    marginTop: spacing.sm,
  },
});
