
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

  navigationHeader: {
    height: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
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
    gap: 10,
    marginBottom: 24,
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

  formCard: {
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.card,
    padding: 15,
    gap: 11,
  },

  locationField: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.input,
    backgroundColor: UI.surface,
    paddingHorizontal: 17,
    gap: 15,
  },

  locationFieldError: {
    borderColor: UI.error,
  },

  locationTextContainer: {
    flex: 1,
    gap: 3,
  },

  locationTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: UI.navy,
  },

  locationValue: {
    fontSize: 15,
    color: UI.muted,
  },

  errorText: {
    color: UI.error,
    fontSize: 12,
    marginLeft: 4,
  },

  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 22,
    marginBottom: 8,
    paddingHorizontal: 3,
    minHeight: 48,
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
    paddingTop: 64,
    gap: 14,
  },

  informationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: UI.softBackground,
    borderRadius: radius.card,
    padding: 16,
    marginTop: 4,
  },

  informationContent: {
    flex: 1,
    gap: 4,
  },

  informationTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: UI.navy,
  },

  informationDescription: {
    fontSize: 13,
    lineHeight: 19,
    color: UI.muted,
  },

  pressed: {
    opacity: 0.75,
  },

  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
    padding: 22,
  },

  modalCard: {
    backgroundColor: UI.surface,
    borderRadius: radius.card,
    padding: 22,
    gap: 14,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: UI.navy,
  },

  modalDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: UI.muted,
  },

  modalInput: {
    minHeight: 55,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.input,
    paddingHorizontal: 15,
    color: UI.navy,
    fontSize: 16,
    backgroundColor: UI.surface,
  },

  modalCancel: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },

  modalCancelText: {
    color: UI.teal,
    fontSize: 15,
    fontWeight: '600',
  },
});
