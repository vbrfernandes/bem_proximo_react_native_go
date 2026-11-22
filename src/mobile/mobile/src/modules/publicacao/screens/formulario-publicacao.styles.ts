/** Estilos compartilhados pelos formulários de necessidade, oferta e campanha (telas 20 a 22). */
import { StyleSheet } from 'react-native';

import { UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: UI.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 15,
    paddingBottom: 32,
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  campos: {
    gap: 12,
  },
  carregando: {
    marginTop: 48,
  },
  linha: {
    flexDirection: 'row',
    gap: 10,
  },
  coluna: {
    flex: 1,
  },
  aviso: {
    marginTop: 20,
  },
  acoes: {
    marginTop: 'auto',
    paddingTop: 32,
    gap: 12,
  },
});
