import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

/** Estilos compartilhados por CampoTexto e CampoSelecao. */
export const styles = StyleSheet.create({
  wrapper: {
    gap: 4,
  },
  campo: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: UI.surface,
    borderColor: UI.border,
    borderWidth: 1.5,
    borderRadius: radius.input,
    paddingHorizontal: 17,
    gap: 15,
  },
  campoMultilinha: {
    alignItems: 'flex-start',
    paddingTop: 12,
  },
  campoCompacto: {
    paddingHorizontal: 12,
    gap: 8,
  },
  iconeMultilinha: {
    marginTop: 8,
  },
  campoErro: {
    borderColor: UI.error,
  },
  campoDesabilitado: {
    backgroundColor: UI.softBackground,
  },
  conteudo: {
    flex: 1,
    paddingVertical: 8,
  },
  rotulo: {
    fontSize: 14,
    fontWeight: '700',
    color: UI.navy,
  },
  linhaValor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 28,
    paddingVertical: 0,
    // O Android coloca um recuo padrão no TextInput; sem ele o texto alinha com o rótulo.
    paddingHorizontal: 0,
    fontSize: 16,
    color: UI.navy,
  },
  inputMultilinha: {
    minHeight: 84,
    paddingTop: 2,
  },
  valor: {
    fontSize: 16,
    color: UI.navy,
    marginTop: 2,
  },
  valorVazio: {
    color: UI.muted,
  },
  detalhe: {
    fontSize: 13,
    color: UI.muted,
    marginTop: 2,
  },
  sufixo: {
    fontSize: 15,
    fontWeight: '600',
    color: UI.muted,
  },
  rodape: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    minHeight: 0,
  },
  erro: {
    flex: 1,
    fontSize: 12,
    color: UI.error,
    marginLeft: 4,
  },
  contador: {
    fontSize: 12,
    color: UI.muted,
  },
  pressionado: {
    opacity: 0.75,
  },
});
