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

  header: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 28,
  },
  title: {
    fontSize: 29,
    fontWeight: '800',
    lineHeight: 37,
    color: UI.navy,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 23,
    color: UI.muted,
    textAlign: 'center',
  },
  fields: {
    gap: 12,
  },
  confirmacaoCodigo: {
    marginTop: 12,
    alignItems: 'center',
    gap: 8,
  },
  rotuloCodigo: {
    fontSize: 15,
    fontWeight: '700',
    color: UI.navy,
    textAlign: 'center',
  },
  codigo: {
    marginTop: 0,
  },
  ajudaCodigo: {
    fontSize: 13,
    lineHeight: 19,
    color: UI.muted,
    textAlign: 'center',
  },
  forgotPassword: {
    alignSelf: 'flex-start',
    marginTop: 22,
    paddingVertical: 10,
    paddingRight: 16,
  },
  forgotPasswordText: {
    fontSize: 15,
    fontWeight: '700',
    color: UI.teal,
  },
  actions: {
    marginTop: 'auto',
    paddingTop: 40,
    gap: 12,
  },
  pressed: {
    opacity: 0.75,
  },
});
