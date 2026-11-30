import { StyleSheet } from 'react-native';

import { UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    marginVertical: 5,
  },
  linhaMinha: {
    justifyContent: 'flex-end',
  },
  linhaOutro: {
    justifyContent: 'flex-start',
  },
  bolha: {
    maxWidth: '80%',
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 4,
  },
  bolhaMinha: {
    backgroundColor: '#FFF6DD',
    borderColor: UI.orange,
    borderBottomRightRadius: 4,
  },
  bolhaOutro: {
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderBottomLeftRadius: 4,
  },
  bolhaEnviando: {
    opacity: 0.6,
  },
  bolhaFalhou: {
    borderColor: UI.error,
  },
  // O Pressable envolve a bolha: ele que limita a largura.
  bolhaToque: {
    maxWidth: '80%',
    alignItems: 'flex-end',
  },
  bolhaInteira: {
    maxWidth: '100%',
  },
  pressed: {
    opacity: 0.75,
  },
  texto: {
    fontSize: 15,
    lineHeight: 21,
    color: UI.navy,
  },
  horario: {
    alignSelf: 'flex-end',
    fontSize: 11,
    color: UI.muted,
  },
  rodapeFalhou: {
    color: UI.error,
  },
});
