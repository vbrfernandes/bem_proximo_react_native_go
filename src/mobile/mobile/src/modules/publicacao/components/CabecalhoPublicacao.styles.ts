import { StyleSheet } from 'react-native';

import { UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  navegacao: {
    height: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  voltar: {
    position: 'absolute',
    left: 0,
    width: 51,
    height: 51,
    backgroundColor: UI.surface,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: UI.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 190,
    height: 70,
  },
  cabecalho: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  titulo: {
    fontSize: 29,
    fontWeight: '800',
    lineHeight: 37,
    color: UI.navy,
    textAlign: 'center',
  },
  subtitulo: {
    fontSize: 15,
    lineHeight: 23,
    color: UI.muted,
    textAlign: 'center',
  },
  pressionado: {
    opacity: 0.75,
  },
});
