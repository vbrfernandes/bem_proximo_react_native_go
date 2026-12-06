
import { StyleSheet } from 'react-native';

import { radius, spacing, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.input,
    padding: spacing.lg,
  },

  cabecalho: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },

  titulo: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: UI.navy,
  },

  contador: {
    fontSize: 13,
    fontWeight: '700',
    color: UI.muted,
  },

  descricao: {
    fontSize: 13,
    lineHeight: 19,
    color: UI.muted,
  },

  grade: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },

  miniatura: {
    width: 94,
    height: 110,
    borderRadius: radius.button,
    backgroundColor: UI.imagePlaceholder,
    overflow: 'hidden',
    position: 'relative',
  },

  imagem: {
    width: '100%',
    height: '100%',
  },

  remover: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: UI.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  adicionar: {
    minHeight: 120,
    padding: spacing.lg,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: UI.teal,
    borderStyle: 'dashed',
    backgroundColor: UI.softBackground,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },

  adicionarTitulo: {
    fontSize: 15,
    fontWeight: '700',
    color: UI.teal,
  },

  adicionarDescricao: {
    fontSize: 12,
    color: UI.muted,
    textAlign: 'center',
  },

  orientacao: {
    fontSize: 12,
    lineHeight: 18,
    color: UI.muted,
  },

  erro: {
    color: UI.error,
    fontSize: 13,
    lineHeight: 19,
  },

  desabilitado: {
    opacity: 0.5,
  },

  pressionado: {
    opacity: 0.75,
  },
});
