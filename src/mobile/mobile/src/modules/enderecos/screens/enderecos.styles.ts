import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

/** Estilos das telas de endereço, no mesmo padrão da tela Alterar senha. */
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
    marginBottom: 24,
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
  lista: {
    gap: 12,
  },
  avisos: {
    gap: 12,
    marginBottom: 16,
  },
  carregando: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  vazio: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 32,
    paddingHorizontal: 12,
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1.5,
    borderRadius: radius.card,
  },
  vazioTitulo: {
    fontSize: 17,
    fontWeight: '700',
    color: UI.navy,
    textAlign: 'center',
  },
  vazioTexto: {
    fontSize: 14,
    lineHeight: 21,
    color: UI.muted,
    textAlign: 'center',
  },
  dica: {
    fontSize: 13,
    lineHeight: 19,
    color: UI.muted,
    textAlign: 'center',
    marginTop: 14,
  },
  actions: {
    marginTop: 'auto',
    paddingTop: 32,
    gap: 12,
  },
  pressed: {
    opacity: 0.75,
  },
});
