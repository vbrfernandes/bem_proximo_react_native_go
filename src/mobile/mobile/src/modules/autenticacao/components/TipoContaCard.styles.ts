
import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 106,
    paddingHorizontal: 15,
    paddingVertical: 15,
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.card,
    gap: 15,
  },

  iconContainer: {
    width: 62,
    height: 62,
    borderRadius: 17,
    backgroundColor: '#FFF3D1',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },

  textContainer: {
    flex: 1,
    gap: 4,
  },

  title: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    color: UI.navy,
  },

  description: {
    fontSize: 14,
    lineHeight: 20,
    color: UI.muted,
  },

  chevronContainer: {
    width: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pressed: {
    opacity: 0.75,
    borderColor: UI.teal,
  },
});
