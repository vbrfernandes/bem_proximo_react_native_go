import { StyleSheet } from "react-native";
import { spacing, UI } from "@/styles/tokens";

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: UI.background,
  },

  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 36,
  },

  content: {
    width: "100%",
    maxWidth: 460,
  },

  brandRow: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },

  logo: {
    width: 160,
    height: 60,
  },

  perfilAtalho: {
    position: "absolute",
    right: 0,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#E9E5D9",
    alignItems: "center",
    justifyContent: "center",
  },

  busca: {
    minHeight: 50,
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    marginBottom: 12,
  },

  buscaTexto: {
    flex: 1,
    color: UI.muted,
    fontSize: 14,
    lineHeight: 19,
  },

  acoesBusca: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 22,
  },

  acaoBusca: {
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 26,
    backgroundColor: UI.surface,
    minHeight: 44,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  acaoBuscaAtiva: {
    borderColor: UI.orange,
    backgroundColor: "#FFF2CA",
  },

  acaoBuscaTexto: {
    color: UI.navy,
    fontSize: 14,
    fontWeight: "700",
  },

  secaoTitulo: {
    color: UI.navy,
    fontSize: 19,
    fontWeight: "800",
    marginBottom: 12,
  },

  dadosExemplo: {
    alignSelf: "flex-start",
    color: "#805000",
    backgroundColor: "#FFF0C4",
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.4,
    marginBottom: 10,
  },

  campanhaCard: {
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    marginBottom: 20,
  },

  campanhaImagem: {
    height: 128,
    backgroundColor: "#E9E5D9",
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },

  campanhaImagemTexto: {
    color: UI.muted,
    fontSize: 13,
    fontWeight: "700",
  },

  campanhaTopo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  campanhaTitulo: {
    flex: 1,
    color: UI.navy,
    fontSize: 16,
    fontWeight: "800",
  },

  etiquetaCampanha: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: "#DFECF2",
  },

  etiquetaCampanhaTexto: {
    color: UI.teal,
    fontSize: 11,
    fontWeight: "700",
  },

  campanhaLocal: {
    color: UI.muted,
    fontSize: 12,
    marginTop: 8,
    marginBottom: 10,
  },

  barraProgresso: {
    height: 8,
    borderRadius: 10,
    backgroundColor: "#E9E5D9",
    overflow: "hidden",
  },

  preenchimentoProgresso: {
    height: "100%",
    borderRadius: 10,
    backgroundColor: UI.orange,
  },

  campanhaProgressoTexto: {
    color: UI.navy,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 8,
  },

  cabecalhoSecao: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  verTudo: {
    color: UI.teal,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 12,
  },

  listaCompacta: {
    marginBottom: 10,
  },

  textoVazio: {
    color: UI.muted,
    fontSize: 13,
    marginBottom: 16,
  },

  aviso: {
    backgroundColor: UI.softBackground,
    borderRadius: 14,
    padding: 14,
    marginTop: 10,
    marginBottom: 18,
  },

  avisoTitulo: {
    color: UI.navy,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 5,
  },

  avisoTexto: {
    color: UI.muted,
    fontSize: 12,
    lineHeight: 18,
  },

  rodapeAcoes: {
    gap: spacing.md,
    marginBottom: spacing.lg,
  },

  pressed: {
    opacity: 0.75,
  },
});
