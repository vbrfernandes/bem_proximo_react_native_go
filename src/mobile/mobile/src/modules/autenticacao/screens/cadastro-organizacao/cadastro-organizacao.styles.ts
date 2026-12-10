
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
    paddingBottom: 22,
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },

  header: {
    alignItems: 'center',
    gap: 10,
    marginBottom: 24,
  },
  title: {
    fontSize: 29,
    fontWeight: '800',
    lineHeight: 37,
    textAlign: 'center',
    color: UI.navy,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
    color: UI.muted,
    paddingHorizontal: 8,
  },
  formCard: {
    padding: 15,
    gap: 11,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.card,
    backgroundColor: UI.surface,
  },
  selectField: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    paddingHorizontal: 17,
    borderWidth: 1.5,
    borderRadius: radius.input,
    borderColor: UI.border,
    backgroundColor: UI.surface,
  },
  selectError: {
    borderColor: UI.error,
  },
  selectContent: {
    flex: 1,
    gap: 3,
  },
  selectLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: UI.navy,
  },
  selectValue: {
    fontSize: 15,
    color: UI.muted,
  },
  errorText: {
    fontSize: 12,
    color: UI.error,
    marginLeft: 4,
    marginTop: 4,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    gap: 12,
    marginTop: 22,
    paddingHorizontal: 3,
  },
  checkbox: {
    width: 23,
    height: 23,
    borderWidth: 1.5,
    borderColor: UI.muted,
    borderRadius: 3,
    backgroundColor: UI.surface,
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
  termsText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
    color: UI.muted,
  },
  termsBold: {
    fontWeight: '700',
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 70,
    gap: 14,
  },
  pressed: {
    opacity: 0.75,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 22,
    backgroundColor: 'rgba(0,0,0,0.42)',
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: 13,
    padding: 22,
    borderRadius: radius.card,
    backgroundColor: UI.surface,
  },
  modalTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: UI.navy,
  },
  modalDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: UI.muted,
  },
  modalInput: {
    minHeight: 54,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.input,
    paddingHorizontal: 15,
    backgroundColor: UI.surface,
    color: UI.navy,
    fontSize: 16,
  },
  typeOption: {
    minHeight: 52,
    paddingHorizontal: 15,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.input,
  },
  typeOptionSelected: {
    borderColor: UI.teal,
    backgroundColor: UI.softBackground,
  },
  typeOptionText: {
    fontSize: 15,
    fontWeight: '600',
    color: UI.navy,
  },
  modalCancel: {
    minHeight: 42,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: UI.teal,
  },
});
