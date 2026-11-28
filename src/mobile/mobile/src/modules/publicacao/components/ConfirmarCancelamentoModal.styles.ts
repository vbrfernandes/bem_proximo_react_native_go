
import { StyleSheet } from 'react-native';

import { UI, radius } from '@/styles/tokens';

export const styles = StyleSheet.create({
  fundo: {
    flex: 1,
    backgroundColor: 'rgba(5, 24, 44, 0.50)',
  },

  scroll: {
    flex: 1,
  },

  centralizar: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },

  modal: {
    width: '100%',
    maxWidth: 380,

    backgroundColor: UI.surface,
    borderRadius: radius.card,

    paddingHorizontal: 20,
    paddingVertical: 24,

    gap: 14,

    elevation: 8,

    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },

  iconeAlerta: {
    width: 66,
    height: 66,

    borderRadius: 33,

    backgroundColor: '#FCE5E2',

    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',

    marginBottom: 3,
  },

  iconeSucesso: {
    backgroundColor: '#E3F4E9',
  },

  titulo: {
    color: UI.navy,
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '800',
    textAlign: 'center',
  },

  descricao: {
    color: UI.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },

  motivo: {
    flexDirection: 'row',
    alignItems: 'center',

    minHeight: 62,

    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.input,

    backgroundColor: UI.surface,

    paddingHorizontal: 12,
    paddingVertical: 10,

    gap: 10,
  },

  motivoConteudo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },

  motivoRotulo: {
    color: UI.navy,
    fontSize: 13,
    fontWeight: '700',
  },

  motivoValor: {
    color: UI.navy,
    fontSize: 15,
  },

  motivoPlaceholder: {
    color: UI.muted,
  },

  opcoes: {
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: radius.input,
    overflow: 'hidden',
  },

  opcao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',

    paddingHorizontal: 12,
    paddingVertical: 13,

    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: UI.border,

    gap: 8,
  },

  opcaoAtiva: {
    backgroundColor: '#FFF4D6',
  },

  opcaoTexto: {
    flex: 1,
    color: UI.navy,
    fontSize: 14,
  },

  acoes: {
    gap: 12,
  },

  confirmar: {
    minHeight: 52,

    backgroundColor: UI.error,
    borderRadius: radius.button,

    justifyContent: 'center',
    alignItems: 'center',

    paddingHorizontal: 12,
  },

  confirmarTexto: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },

  manter: {
    minHeight: 52,

    backgroundColor: UI.surface,

    borderWidth: 1,
    borderColor: UI.teal,
    borderRadius: radius.button,

    alignItems: 'center',
    justifyContent: 'center',

    paddingHorizontal: 12,
  },

  manterTexto: {
    color: UI.teal,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },

  erro: {
    color: UI.error,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },

  pressionado: {
    opacity: 0.8,
  },

  desabilitado: {
    opacity: 0.5,
  },
});
