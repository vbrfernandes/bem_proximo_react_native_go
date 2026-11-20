import { StyleSheet } from "react-native";

import { radius, UI } from "@/styles/tokens";

export const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    borderRadius: radius.button,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  primary: {
    backgroundColor: UI.orange,
  },
  outline: {
    backgroundColor: UI.surface,
    borderWidth: 1.5,
    borderColor: UI.teal,
  },
  text: {
    fontSize: 18,
    fontWeight: "700",
  },
  primaryText: {
    color: UI.navy,
  },
  outlineText: {
    color: UI.teal,
  },
  pressed: {
    opacity: 0.78,
  },
  disabled: {
    opacity: 0.5,
  },
  danger: {
    backgroundColor: "#B42318",
  },

  dangerText: {
    color: "#FFFFFF",
  },
});
