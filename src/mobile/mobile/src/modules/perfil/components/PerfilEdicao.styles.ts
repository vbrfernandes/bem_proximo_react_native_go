import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: UI.softBackground,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  formCard: {
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.card,
    padding: 15,
    gap: 11,
  },
  hint: {
    fontSize: 13,
    lineHeight: 19,
    color: UI.muted,
    textAlign: 'center',
  },
  actions: {
    gap: 14,
    marginTop: 8,
  },
});
