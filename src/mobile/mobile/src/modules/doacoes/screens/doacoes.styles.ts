import { StyleSheet } from "react-native";

import { UI } from "@/styles/tokens";

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: UI.background,
  },

  scroll: {
    flex: 1,
  },

  conteudo: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },

  cabecalho: {
    height: 68,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    marginBottom: 2,
  },

  botaoVoltar: {
    position: "absolute",
    left: 0,
    top: 10,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: UI.border,
    backgroundColor: UI.surface,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },

  setaVoltar: {
    color: UI.navy,
    fontSize: 30,
    lineHeight: 36,
  },

  logo: {
    width: 155,
    height: 62,
  },

  tituloTela: {
    color: UI.navy,
    fontSize: 26,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 6,
  },

  subtituloTela: {
    color: UI.muted,
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
    marginBottom: 16,
    paddingHorizontal: 10,
  },

  capa: {
    height: 185,
    borderRadius: 20,
    backgroundColor: "#E8E4D5",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    overflow: "hidden",
  },

  capaCentro: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },

  capaTexto: {
    color: UI.muted,
    fontSize: 15,
    fontWeight: "700",
  },

  situacaoBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFF0C6",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    zIndex: 1,
  },

  situacaoBadgeTexto: {
    color: "#795000",
    fontSize: 12,
    fontWeight: "700",
  },

  cartao: {
    backgroundColor: UI.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: UI.border,
    padding: 16,
    marginBottom: 12,
  },

  etiqueta: {
    backgroundColor: "#FFF0C6",
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 10,
  },

  etiquetaTexto: {
    color: "#754B00",
    fontSize: 14,
    fontWeight: "700",
  },

  tituloDoacao: {
    color: UI.navy,
    fontSize: 23,
    fontWeight: "800",
    marginBottom: 8,
  },

  descricao: {
    color: UI.muted,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 8,
  },

  linhaDetalhe: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 59,
    borderTopWidth: 1,
    borderTopColor: UI.border,
    paddingVertical: 10,
    gap: 10,
  },

  detalheRotulo: {
    flex: 1,
    maxWidth: "52%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  rotuloDetalhe: {
    color: UI.muted,
    fontSize: 14,
    fontWeight: "700",
    flexShrink: 1,
  },

  valorDetalhe: {
    color: UI.navy,
    fontSize: 14,
    fontWeight: "800",
    flex: 1,
    textAlign: "right",
  },

  tituloSecao: {
    color: UI.navy,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 14,
  },

  participanteLinha: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: UI.border,
    gap: 12,
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#E8E4D5",
    alignItems: "center",
    justifyContent: "center",
  },

  avatarTexto: {
    fontSize: 23,
  },

  participanteInfo: {
    flex: 1,
  },

  participanteNome: {
    color: UI.navy,
    fontSize: 16,
    fontWeight: "800",
  },

  participantePapel: {
    color: UI.muted,
    fontSize: 13,
    marginTop: 2,
  },

  verificado: {
    color: "#13743B",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
  },

  setaParticipante: {
    color: UI.muted,
    fontSize: 26,
  },

  etapaLinha: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 10,
  },

  indicadorEtapa: {
    width: 27,
    height: 27,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: "#B8B4A5",
    alignItems: "center",
    justifyContent: "center",
  },

  indicadorConcluido: {
    backgroundColor: "#16713A",
    borderColor: "#16713A",
  },

  indicadorAtual: {
    borderColor: UI.orange,
    backgroundColor: UI.surface,
  },

  indicadorTexto: {
    color: UI.surface,
    fontSize: 15,
    fontWeight: "800",
  },

  etapaTitulo: {
    color: UI.navy,
    fontSize: 14,
    fontWeight: "800",
    flex: 1,
  },

  etapaSituacao: {
    color: UI.muted,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "right",
    maxWidth: 115,
  },

  textoConcluido: {
    color: "#16713A",
  },

  textoAtual: {
    color: "#795000",
  },

  textoAuxiliar: {
    color: UI.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },

  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 10,
    backgroundColor: UI.background,
    borderTopWidth: 1,
    borderTopColor: UI.border,
  },

  espacoBotoes: {
    gap: 12,
    marginTop: 14,
  },

  avisoMock: {
    backgroundColor: "#FFF0C6",
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },

  avisoMockTexto: {
    color: "#795000",
    fontSize: 13,
    lineHeight: 20,
  },

  estadoVazio: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    gap: 16,
  },

  modalFundo: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "center",
    padding: 20,
  },

  modalConteudo: {
    backgroundColor: UI.surface,
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },

  historicoLinha: {
    borderBottomWidth: 1,
    borderBottomColor: UI.border,
    paddingVertical: 10,
  },

  historicoTexto: {
    color: UI.navy,
    fontSize: 14,
    fontWeight: "700",
  },
  campoData: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 12,
    backgroundColor: UI.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: UI.navy,
    fontSize: 16,
  },

  campoMensagem: {
    minHeight: 100,
    maxHeight: 180,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 12,
    backgroundColor: UI.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: UI.navy,
    fontSize: 14,
    lineHeight: 21,
    textAlignVertical: "top",
  },

  mensagemEnviada: {
    backgroundColor: "#E8F3ED",
    borderRadius: 12,
    padding: 12,
    gap: 4,
    alignSelf: "flex-end",
    maxWidth: "90%",
  },
});
