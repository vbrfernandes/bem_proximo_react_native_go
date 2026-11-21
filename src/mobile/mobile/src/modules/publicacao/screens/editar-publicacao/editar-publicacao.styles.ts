import { StyleSheet } from "react-native";

import { UI, radius } from "@/styles/tokens";

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: UI.background,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    padding: 22,
    paddingBottom: 32,
  },
  content: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
  },
  formulario: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.input,
    padding: 12,
    gap: 12,
  },
  linha: {
    flexDirection: "row",
    gap: 10,
  },
  coluna: {
    flex: 1,
    minWidth: 0,
  },
  secao: {
    color: UI.navy,
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 2,
  },
  fotos: {
    flexDirection: "row",
    gap: 8,
  },
  foto: {
    flex: 1,
    minHeight: 88,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#CBBFA6",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: UI.surface,
    gap: 4,
  },
  fotoAtiva: {
    backgroundColor: "#ECE7DB",
    borderStyle: "solid",
  },
  textoFoto: {
    color: UI.muted,
    fontSize: 11,
    textAlign: "center",
  },
  mapa: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
    padding: 16,
    borderColor: UI.border,
    borderWidth: 1,
    borderRadius: radius.input,
    backgroundColor: UI.surface,
    marginTop: 12,
  },
  mapaInfo: {
    flex: 1,
    gap: 5,
  },
  mapaDescricao: {
    color: UI.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  aviso: {
    marginTop: 14,
  },
  acoes: {
    marginTop: "auto",
    paddingTop: 32,
    gap: 12,
  },
  cancelar: {
    minHeight: 54,
    borderWidth: 1.5,
    borderColor: UI.error,
    borderRadius: radius.button,
    backgroundColor: UI.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelarTexto: {
    color: UI.error,
    fontSize: 17,
    fontWeight: "700",
  },

  // Botões de contato — UI-D02
  contatoLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  contatoBotao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 11,
    minHeight: 46,
    flexShrink: 1,
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 30,
  },

  contatoBotaoAtivo: {
    backgroundColor: '#FFF4D6',
    borderColor: UI.orange,
  },

  contatoTexto: {
    fontSize: 15,
    fontWeight: '700',
    color: UI.navy,
  },

});
