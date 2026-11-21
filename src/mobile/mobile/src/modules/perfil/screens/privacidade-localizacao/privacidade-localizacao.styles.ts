
import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: UI.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 18,
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  navigationHeader: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  backButton: {
    position: 'absolute',
    left: 0,
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: UI.border,
    backgroundColor: UI.surface,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  logo: {
    width: 155,
    height: 62,
  },
  screenTitle: {
    color: UI.navy,
    fontSize: 27,
    lineHeight: 31,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 18,
  },
  cardsGroup: {
    gap: 10,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.input,
    paddingHorizontal: 12,
    paddingVertical: 12,
    minHeight: 72,
  },
  documentCard: {
    minHeight: 58,
  },
  cardText: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    color: UI.navy,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  cardDescription: {
    color: UI.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  mockNotice: {
    marginTop: 12,
    color: UI.muted,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
