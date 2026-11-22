import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  wrapper: {
    gap: 8,
  },
  rotulo: {
    fontSize: 15,
    fontWeight: '800',
    color: UI.navy,
  },
  grupo: {
    flexDirection: 'row',
    gap: 6,
    padding: 5,
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.input,
  },
  grupoErro: {
    borderColor: UI.error,
  },
  opcao: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  opcaoAtiva: {
    backgroundColor: '#FFF4D6',
    borderColor: UI.orange,
  },
  opcaoTexto: {
    fontSize: 15,
    fontWeight: '600',
    color: UI.muted,
  },
  opcaoTextoAtivo: {
    color: UI.navy,
    fontWeight: '800',
  },
  erro: {
    fontSize: 12,
    color: UI.error,
    marginLeft: 4,
  },
  pressionado: {
    opacity: 0.75,
  },
});
