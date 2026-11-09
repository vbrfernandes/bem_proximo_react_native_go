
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
    paddingTop: 18,
    paddingBottom: 22,
  },

  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },

  navigationHeader: {
    height: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },

  backButton: {
    position: 'absolute',
    left: 0,
    width: 51,
    height: 51,
    borderRadius: 26,
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    justifyContent: 'center',
    alignItems: 'center',
  },

  backButtonPressed: {
    opacity: 0.7,
  },

  logo: {
    width: 190,
    height: 72,
  },

  introduction: {
    alignItems: 'center',
    gap: 14,
    marginBottom: 25,
  },

  title: {
    fontSize: 29,
    lineHeight: 37,
    fontWeight: '800',
    color: UI.navy,
    textAlign: 'center',
  },

  subtitle: {
    fontSize: 15,
    lineHeight: 23,
    color: UI.muted,
    textAlign: 'center',
    paddingHorizontal: 5,
  },

  optionsContainer: {
    gap: 14,
  },

  footer: {
    marginTop: 'auto',
    paddingTop: 38,
  },
});
