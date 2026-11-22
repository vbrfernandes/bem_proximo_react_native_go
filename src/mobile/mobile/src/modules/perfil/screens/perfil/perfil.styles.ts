import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

// Estrutura de cabeçalho e espaçamentos igual às telas de cadastro.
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
  navigationHeader: {
    height: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  backButton: {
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
  header: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  title: {
    fontSize: 29,
    fontWeight: '800',
    color: UI.navy,
    lineHeight: 37,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 23,
    color: UI.muted,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  feedback: {
    marginBottom: 16,
  },
  state: {
    alignItems: 'center',
    gap: 16,
    paddingVertical: 48,
  },
  stateText: {
    fontSize: 15,
    color: UI.muted,
  },
  stateAction: {
    alignSelf: 'stretch',
  },
  pressed: {
    opacity: 0.75,
  },
  devPanel: {
    marginTop: 28,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: UI.muted,
    borderRadius: radius.input,
    padding: 12,
    gap: 10,
  },
  devTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: UI.muted,
  },
  devLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: UI.muted,
    marginTop: 4,
  },
  devHint: {
    fontSize: 12,
    lineHeight: 17,
    color: UI.muted,
    fontStyle: 'italic',
  },
  devRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: UI.teal,
    backgroundColor: UI.surface,
  },
  chipActive: {
    backgroundColor: UI.teal,
  },
  chipDisabled: {
    opacity: 0.4,
  },
  chipText: {
    fontSize: 13,
    color: UI.teal,
  },
  chipTextActive: {
    color: UI.surface,
    fontWeight: '700',
  },

  logoutContainer: {
  marginTop: 28,
},

logoutButton: {
  minHeight: 52,
  borderRadius: radius.input,
  borderWidth: 1.5,
  borderColor: UI.teal,
  backgroundColor: UI.surface,
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  gap: 10,
  paddingHorizontal: 14,
  paddingVertical: 8,
},

logoutText: {
  color: UI.teal,
  fontSize: 15,
  fontWeight: "700",
},

logoutDisabled: {
  opacity: 0.5,
},
});
