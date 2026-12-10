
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

  backButtonPressed: {
    opacity: 0.7,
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
