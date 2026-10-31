import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  wrapper: {
    gap: 5,
  },
  field: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1.5,
    borderRadius: radius.input,
    paddingHorizontal: 17,
    gap: 15,
  },
  fieldReadOnly: {
    backgroundColor: UI.softBackground,
  },
  fieldError: {
    borderColor: UI.error,
  },
  content: {
    flex: 1,
    paddingVertical: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: UI.navy,
  },
  input: {
    minHeight: 28,
    paddingVertical: 0,
    fontSize: 16,
    color: UI.navy,
  },
  inputReadOnly: {
    color: UI.muted,
  },
  errorText: {
    fontSize: 12,
    color: UI.error,
    marginLeft: 4,
  },
});
