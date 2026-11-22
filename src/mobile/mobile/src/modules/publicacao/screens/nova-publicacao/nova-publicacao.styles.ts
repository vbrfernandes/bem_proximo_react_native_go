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
  tipos: {
    gap: 12,
    marginBottom: 28,
  },
  secaoTitulo: {
    fontSize: 19,
    fontWeight: '800',
    color: UI.navy,
  },
  secaoTexto: {
    fontSize: 13,
    color: UI.muted,
    marginTop: 2,
    marginBottom: 12,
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
