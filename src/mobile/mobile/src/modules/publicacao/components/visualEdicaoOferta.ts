
import { createContext } from 'react';
import { StyleSheet } from 'react-native';

import { UI } from '@/styles/tokens';

export const VisualEdicaoOfertaContext = createContext(false);

export const visualStyles = StyleSheet.create({
  // Estrutura da página
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 20,
  },

  cartaoFormulario: {
    backgroundColor: UI.surface,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 17,
    padding: 10,
    gap: 10,
  },

  // Cabeçalho
  navegacao: {
    height: 54,
    marginBottom: 10,
  },

  voltar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
  },

  logo: {
    width: 140,
    height: 52,
  },

  cabecalho: {
    gap: 5,
    marginBottom: 16,
  },

  titulo: {
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '800',
  },

  subtitulo: {
    fontSize: 14,
    lineHeight: 19,
    maxWidth: 320,
  },

  // Campos do formulário
  campos: {
    gap: 10,
  },

  wrapper: {
    gap: 2,
  },

  campo: {
    minHeight: 58,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    gap: 10,
  },

  campoCompacto: {
    paddingHorizontal: 9,
    gap: 6,
  },

  campoMultilinha: {
    paddingTop: 8,
  },

  iconeMultilinha: {
    marginTop: 4,
  },

  conteudo: {
    minWidth: 0,
    paddingVertical: 6,
  },

  rotulo: {
    fontSize: 13,
    fontWeight: '700',
  },

  input: {
    fontSize: 15,
    minHeight: 23,
  },

  inputMultilinha: {
    minHeight: 62,
  },

  valor: {
    fontSize: 15,
    marginTop: 2,
  },

  detalhe: {
    fontSize: 12,
    lineHeight: 16,
  },

  contador: {
    fontSize: 10,
  },

  // Itens da oferta
  secaoItens: {
    gap: 10,
  },

  tituloItens: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },

  cartaoItem: {
    padding: 0,
    gap: 10,
    backgroundColor: 'transparent',
    borderRadius: 0,
  },

  separadorItem: {
    borderTopWidth: 1,
    borderTopColor: UI.border,
    paddingTop: 12,
    marginTop: 2,
  },

  cabecalhoItem: {
    minHeight: 24,
  },

  linhaItens: {
    gap: 8,
  },

  adicionarItem: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 14,
    gap: 6,
  },

  adicionarTexto: {
    fontSize: 14,
  },

  // Botões inferiores
  acoes: {
    marginTop: 'auto',
    paddingTop: 20,
    gap: 10,
  },

  cancelar: {
    flexDirection: 'row',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
  },

  cancelarTexto: {
    fontSize: 16,
    fontWeight: '700',
  },
});
