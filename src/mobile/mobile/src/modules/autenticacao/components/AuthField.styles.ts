
import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  wrapper: {
    gap: 5,
  },
  field: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1.5,
    borderRadius: radius.input,
    paddingHorizontal: 17,
    gap: 16,
  },
  fieldError: {
    borderColor: UI.error,
  },
  input: {
    flex: 1,
    minHeight: 55,
    paddingVertical: 0,
    fontSize: 16,
    letterSpacing: 0,
    color: UI.navy,
  },
  visibilityButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 12,
    color: UI.error,
    marginLeft: 4,
  },
});
