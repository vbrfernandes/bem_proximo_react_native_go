
import { StyleSheet } from 'react-native';

import { UI } from '@/styles/tokens';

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
    paddingTop: 12,
    paddingBottom: 20,
  },

  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },

  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  logo: {
    width: 190,
    height: 72,
  },

  main: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 45,
  },

  iconCircle: {
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: '#FFF3D1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 25,
  },

  title: {
    color: UI.navy,
    fontSize: 29,
    lineHeight: 38,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 12,
  },

  description: {
    fontSize: 16,
    lineHeight: 23,
    color: UI.muted,
    textAlign: 'center',
    maxWidth: 350,
    paddingHorizontal: 4,
  },

  changeEmailButton: {
    minHeight: 48,
    marginTop: 24,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  changeEmailText: {
    color: UI.teal,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },

  feedbackCard: {
    width: '100%',
    marginTop: 18,
    padding: 14,
    backgroundColor: UI.softBackground,
    borderRadius: 12,
  },

  feedbackText: {
    color: UI.teal,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },

  footer: {
    gap: 14,
  },

  pressed: {
    opacity: 0.75,
  },
});
