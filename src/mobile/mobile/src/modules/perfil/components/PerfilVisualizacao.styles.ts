import { StyleSheet } from "react-native";

import { radius, UI } from "@/styles/tokens";

export const styles = StyleSheet.create({
  container: {
    gap: 16,
    paddingBottom: 12,
  },

  identityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.card,
    padding: 16,
  },

  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: UI.softBackground,
    alignItems: "center",
    justifyContent: "center",
  },

  identityText: {
    flex: 1,
    gap: 5,
  },

  name: {
    color: UI.navy,
    fontSize: 22,
    fontWeight: "800",
  },

  accountType: {
    fontSize: 15,
    color: UI.muted,
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },

  locationText: {
    flexShrink: 1,
    color: UI.muted,
    fontSize: 13,
    lineHeight: 18,
  },

  card: {
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.border,
    borderRadius: radius.card,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 10,
  },

  cardTitle: {
    color: UI.navy,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 10,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 50,
    paddingVertical: 9,
  },

  rowLabel: {
    color: UI.muted,
    fontSize: 13,
    fontWeight: "700",
    flexShrink: 1,
  },

  rowValue: {
    flex: 1,
    minWidth: 0,
    color: UI.navy,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "right",
    flexWrap: "wrap",
  },

  rowValueEmpty: {
    fontWeight: "400",
    fontStyle: "italic",
    color: UI.muted,
  },

  quickSection: {
    gap: 12,
    marginTop: 2,
  },

  quickTitle: {
    color: UI.navy,
    fontSize: 19,
    fontWeight: "800",
    marginHorizontal: 4,
  },

  quickGrid: {
    gap: 10,
  },

  quickRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
  },

  accountActions: {
    gap: 12,
    marginTop: 28,
  },

  logoutButton: {
    minHeight: 52,
    borderRadius: radius.input,
    borderWidth: 1.5,
    borderColor: UI.teal,
    backgroundColor: UI.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },

  logoutText: {
    color: UI.teal,
    fontSize: 15,
    fontWeight: "700",
  },

  disabledButton: {
    opacity: 0.5,
  },

  pressed: {
    opacity: 0.7,
  },
});
