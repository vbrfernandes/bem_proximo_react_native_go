import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  secao: {
    gap: 12,
  },
  titulo: {
    fontSize: 17,
    fontWeight: '800',
    color: UI.navy,
    marginTop: 4,
  },
  cartao: {
    gap: 10,
    padding: 12,
    backgroundColor: UI.softBackground,
    borderRadius: radius.card,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 28,
  },
  numero: {
    fontSize: 14,
    fontWeight: '800',
    color: UI.navy,
  },
  remover: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  removerTexto: {
    fontSize: 14,
    fontWeight: '700',
    color: UI.error,
  },
  linha: {
    flexDirection: 'row',
    gap: 10,
  },
  coluna: {
    flex: 1,
  },
  erro: {
    fontSize: 12,
    color: UI.error,
    marginLeft: 4,
  },
  adicionar: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: UI.teal,
    borderRadius: radius.input,
  },
  adicionarTexto: {
    fontSize: 15,
    fontWeight: '700',
    color: UI.teal,
  },
  pressionado: {
    opacity: 0.75,
  },
});
