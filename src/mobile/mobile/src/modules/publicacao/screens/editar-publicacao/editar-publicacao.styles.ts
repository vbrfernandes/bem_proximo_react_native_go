import { StyleSheet } from 'react-native';

import { UI, radius } from '@/styles/tokens';

export const edicaoStyles = StyleSheet.create({
  cartao: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.input,
    padding: 12,
    gap: 12,
  },

  cancelar: {
    minHeight: 56,
    borderWidth: 1.5,
    borderColor: UI.error,
    borderRadius: radius.button,
    backgroundColor: UI.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },

  cancelarTexto: {
    color: UI.error,
    fontSize: 17,
    fontWeight: '700',
  },

  desabilitado: {
    opacity: 0.5,
  },

  indisponivel: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 18,
  },

  tituloIndisponivel: {
    color: UI.navy,
    fontSize: 24,
    fontWeight: '800',
  },

  descricaoIndisponivel: {
    color: UI.muted,
    fontSize: 15,
    lineHeight: 22,
  },
});