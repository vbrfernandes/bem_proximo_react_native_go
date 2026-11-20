import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.card,
    padding: 16,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: UI.softBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityText: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 21,
    fontWeight: '800',
    color: UI.navy,
  },
  accountType: {
    fontSize: 15,
    color: UI.muted,
  },
  card: {
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.card,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 6,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: UI.navy,
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingVertical: 8,
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: UI.muted,
  },
  rowValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: UI.navy,
    textAlign: 'right',
  },
  rowValueEmpty: {
    fontWeight: '400',
    fontStyle: 'italic',
    color: UI.muted,
  },

  deleteAction: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 4,
  },
  deleteActionText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#B42318',
  },
  deleteActionPressed: {
    opacity: 0.72,
  },
});