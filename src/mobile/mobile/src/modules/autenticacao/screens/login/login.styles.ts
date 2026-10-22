
import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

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
    paddingTop: 24,
    paddingBottom: 22,
  },

  content: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    flexGrow: 1,
  },

  logoContainer: {
    alignItems: 'center',
    marginBottom: 18,
  },

  logo: {
    width: 255,
    height: 100,
  },

  header: {
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },

  title: {
    fontSize: 29,
    fontWeight: '800',
    color: UI.navy,
    textAlign: 'center',
    lineHeight: 36,
  },

  subtitle: {
    fontSize: 15,
    lineHeight: 23,
    color: UI.muted,
    textAlign: 'center',
    paddingHorizontal: 6,
  },

  formCard: {
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.card,
    padding: 17,
    gap: 12,
    marginBottom: 20,
  },

  optionsRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },

  rememberButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minHeight: 44,
  },

  checkbox: {
    width: 23,
    height: 23,
    borderWidth: 1.5,
    borderColor: UI.muted,
    borderRadius: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },

  checkboxChecked: {
    backgroundColor: UI.teal,
    borderColor: UI.teal,
  },

  checkmark: {
    fontSize: 15,
    fontWeight: '700',
    color: UI.surface,
  },

  rememberText: {
    color: UI.muted,
    fontSize: 13,
  },

  forgotText: {
    color: UI.teal,
    fontSize: 13,
    fontWeight: '700',
  },

  buttons: {
    gap: 13,
  },

  separator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginVertical: 4,
  },

  separatorLine: {
    height: 1,
    flex: 1,
    backgroundColor: UI.border,
  },

  separatorText: {
    fontSize: 14,
    color: UI.muted,
  },

  securityCard: {
    marginTop: 19,
    padding: 16,
    borderRadius: radius.card,
    backgroundColor: UI.softBackground,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },

  securityTextWrapper: {
    flex: 1,
    gap: 4,
  },

  securityTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: UI.navy,
  },

  securityDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: UI.muted,
  },

  legalText: {
    marginTop: 'auto',
    paddingTop: 70,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    color: UI.muted,
  },
});
