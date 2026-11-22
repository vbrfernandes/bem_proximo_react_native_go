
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
    marginBottom: 28,
  },
  backButton: {
    position: 'absolute',
    left: 0,
    width: 51,
    height: 51,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: UI.border,
    backgroundColor: UI.surface,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  logo: {
    width: 190,
    height: 70,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  warningCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#FBE7E4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  title: {
    fontSize: 30,
    lineHeight: 39,
    fontWeight: '800',
    color: UI.navy,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
    color: UI.muted,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  form: {
    gap: 22,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    gap: 14,
  },
  checkbox: {
    width: 25,
    height: 25,
    borderWidth: 1.5,
    borderColor: '#89919A',
    backgroundColor: UI.surface,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: UI.teal,
    borderColor: UI.teal,
  },
  checkboxMark: {
    color: UI.surface,
    fontSize: 18,
    fontWeight: '700',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
    color: UI.muted,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
    color: UI.teal,
  },
  actions: {
    marginTop: 'auto',
    paddingTop: 48,
    gap: 12,
  },
  deleteButton: {
    minHeight: 56,
    borderRadius: radius.button,
    backgroundColor: UI.error,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  deleteButtonText: {
    color: UI.surface,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.78,
  },
});
