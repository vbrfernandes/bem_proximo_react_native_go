
import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: UI.background,
  },

  flex: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 22,
  },

  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },

  navigationHeader: {
    height: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },

  backButton: {
    position: 'absolute',
    left: 0,
    width: 51,
    height: 51,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: UI.border,
    backgroundColor: UI.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },

  logo: {
    width: 190,
    height: 70,
  },

  header: {
    alignItems: 'center',
    gap: 12,
    marginBottom: 28,
  },

  title: {
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 38,
    color: UI.navy,
    textAlign: 'center',
  },

  subtitle: {
    fontSize: 15,
    lineHeight: 23,
    color: UI.muted,
    textAlign: 'center',
    paddingHorizontal: 6,
  },

  fieldContainer: {
    marginBottom: 22,
  },

  informationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 17,
    paddingVertical: 18,
    backgroundColor: UI.softBackground,
    borderRadius: radius.card,
  },

  informationContent: {
    flex: 1,
    gap: 4,
  },

  informationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: UI.navy,
  },

  informationDescription: {
    fontSize: 14,
    lineHeight: 21,
    color: UI.muted,
  },

  footer: {
    marginTop: 'auto',
    paddingTop: 60,
    gap: 16,
  },

  returnButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },

  returnButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: UI.teal,
  },

  pressed: {
    opacity: 0.75,
  },
});
