import { StyleSheet } from 'react-native';

import { UI } from '@/styles/tokens';

export const styles = StyleSheet.create({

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

  cabecalhoCompacto: { marginBottom: 4, gap: 4 },
  tituloCompacto: { fontSize: 24, lineHeight: 30 },
  pressionado: {
    opacity: 0.75,
  },
});
