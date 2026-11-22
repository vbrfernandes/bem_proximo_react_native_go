import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  fundo: {
    flex: 1,
    backgroundColor: 'rgba(5, 24, 44, 0.45)',
  },
  painel: {
    maxHeight: '70%',
    backgroundColor: UI.background,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    paddingHorizontal: 22,
    paddingTop: 18,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titulo: {
    fontSize: 20,
    fontWeight: '800',
    color: UI.navy,
  },
  fechar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
  },
  lista: {
    gap: 8,
    paddingBottom: 18,
  },
  opcao: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.input,
  },
  opcaoAtiva: {
    borderColor: UI.orange,
    backgroundColor: '#FFF4D6',
  },
  opcaoTextos: {
    flex: 1,
    gap: 2,
  },
  opcaoRotulo: {
    fontSize: 16,
    fontWeight: '600',
    color: UI.navy,
  },
  opcaoDetalhe: {
    fontSize: 13,
    color: UI.muted,
  },
  pressionado: {
    opacity: 0.75,
  },
});
