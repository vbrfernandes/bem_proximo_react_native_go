import { StyleSheet } from "react-native";

import { radius, UI } from "@/styles/tokens";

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
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
  },
  navigationHeader: {
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  backButton: {
    position: "absolute",
    left: 0,
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: UI.border,
    backgroundColor: UI.surface,
    justifyContent: "center",
    alignItems: "center",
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
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 18,
  },
  cardsGroup: {
    gap: 10,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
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
    fontWeight: "800",
    marginBottom: 2,
  },
  cardDescription: {
    color: UI.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  feedback: {
    marginTop: 14,
    padding: 14,
    borderRadius: radius.input,
    backgroundColor: UI.softBackground,
  },
  feedbackText: { color: UI.teal, fontSize: 12, lineHeight: 18 },
  retryButton: {
    minHeight: 40,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  details: { marginTop: 14 },
  detailsHeader: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 4,
  },
  detailsTitle: { flex: 1, fontSize: 12, fontWeight: "600", color: UI.muted },
  detailsContent: {
    padding: 14,
    borderRadius: radius.input,
    backgroundColor: UI.softBackground,
    gap: 12,
  },
  detailText: { color: UI.muted, fontSize: 12, lineHeight: 18 },
  detailLink: { color: UI.teal, fontSize: 12, fontWeight: "700" },
  providerLink: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
  },
  pressed: {
    opacity: 0.72,
  },
});
