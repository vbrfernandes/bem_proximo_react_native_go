import { StyleSheet } from "react-native";

import { radius, UI } from "@/styles/tokens";

export const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 0,
    minHeight: 56, // Antes: 66
    flexDirection: "row",
    alignItems: "center",
    gap: 6, // Antes: 7
    paddingHorizontal: 8, // Antes: 10
    paddingVertical: 6, // Antes: 8
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1.5,
    borderRadius: radius.input,
  },

  titulo: {
    flex: 1,
    minWidth: 0,
    color: UI.navy,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
  },

  pressed: {
    opacity: 0.7,
  },
});
