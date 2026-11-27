import { StyleSheet } from "react-native";

import { UI } from "@/styles/tokens";

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: UI.background,
  },
  container: {
    flex: 1,
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
    paddingHorizontal: 20,
  },
  navigationHeader: {
    height: 72,
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 175,
    height: 64,
  },
  backButton: {
    position: "absolute",
    left: 0,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  titulo: {
    color: UI.navy,
    fontSize: 28,
    fontWeight: "800",
    lineHeight: 36,
    marginTop: 12,
    marginBottom: 16,
  },
  tabs: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 16,
    padding: 4,
    marginBottom: 14,
  },
  tab: {
    flex: 1,
    minHeight: 47,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
  },
  tabAtiva: {
    backgroundColor: "#FFF0C4",
    borderWidth: 1,
    borderColor: UI.orange,
  },
  tabTexto: {
    color: UI.muted,
    fontSize: 13,
    fontWeight: "700",
  },
  tabTextoAtivo: {
    color: UI.navy,
    fontWeight: "800",
  },
  lista: {
    paddingBottom: 20,
    flexGrow: 1,
  },
  footer: {
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: UI.background,
  },
  estado: {
    flex: 1,
    paddingVertical: 48,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  estadoTitulo: {
    fontSize: 17,
    fontWeight: "800",
    color: UI.navy,
    textAlign: "center",
  },
  estadoDescricao: {
    fontSize: 14,
    color: UI.muted,
    lineHeight: 21,
    textAlign: "center",
  },
  botaoRepetir: {
    marginTop: 14,
    width: "100%",
  },
  pressed: {
    opacity: 0.7,
  },
});
