import { StyleSheet } from 'react-native';

import { UI } from '@/styles/tokens';

/** Complementa os estilos da confirmação de e-mail do cadastro, reaproveitados aqui. */
export const styles = StyleSheet.create({
  campo: {
    width: '100%',
    alignItems: 'center',
    marginTop: 22,
  },
  rotuloLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 8,
  },
  rotulo: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 20,
    color: UI.muted,
    textAlign: 'center',
  },
  rotuloEmail: {
    fontWeight: '700',
    color: UI.navy,
  },
  codigo: {
    marginTop: 10,
  },
  codigoConfirmado: {
    borderColor: UI.teal,
    color: UI.teal,
  },
});
