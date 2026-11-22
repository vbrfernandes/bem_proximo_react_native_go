import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

/** Complementa os estilos da tela Alterar senha, que esta tela reaproveita. */
export const styles = StyleSheet.create({
  emailAtual: {
    gap: 4,
    padding: 16,
    marginBottom: 16,
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.input,
  },
  emailAtualRotulo: {
    fontSize: 13,
    fontWeight: '600',
    color: UI.muted,
  },
  emailAtualValor: {
    fontSize: 16,
    fontWeight: '700',
    color: UI.navy,
  },
  aviso: {
    marginBottom: 16,
  },
  semAcesso: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 16,
  },
  semAcessoTexto: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: UI.muted,
  },
});
