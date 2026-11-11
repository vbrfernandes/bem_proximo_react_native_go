
import { StyleSheet } from 'react-native';

import { UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: UI.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 20,
  },
  hero: {
    flexGrow: 1,
    minHeight: 300,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: '100%',
    maxWidth: 320,
    height: 116,
  },
  slogan: {
    marginTop: 16,
    fontSize: 20,
    lineHeight: 27,
    textAlign: 'center',
    fontWeight: '700',
    color: UI.muted,
  },
  footer: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    gap: 14,
  },
  legalText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    color: UI.muted,
    paddingTop: 6,
  },
});