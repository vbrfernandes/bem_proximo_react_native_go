
import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: UI.background,
  },

  scroll: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 22,
  },

  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },

  main: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },

  iconCircle: {
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: '#FFF3D1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 26,
  },

  title: {
    maxWidth: 370,
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 38,
    color: UI.navy,
    textAlign: 'center',
    marginBottom: 12,
  },

  description: {
    maxWidth: 380,
    fontSize: 16,
    lineHeight: 23,
    color: UI.muted,
    textAlign: 'center',
    paddingHorizontal: 5,
    marginBottom: 24,
  },

  informationCard: {
    width: '100%',
    backgroundColor: UI.softBackground,
    borderRadius: radius.card,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 17,
    paddingVertical: 20,
  },

  informationContent: {
    flex: 1,
    gap: 5,
  },

  informationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: UI.navy,
  },

  informationDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: UI.muted,
  },

  feedbackCard: {
    width: '100%',
    marginTop: 18,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: UI.border,
    backgroundColor: UI.surface,
    padding: 15,
  },

  feedbackText: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    color: UI.teal,
  },

  footer: {
    width: '100%',
    gap: 14,
  },
});
