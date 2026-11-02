import { StyleSheet } from 'react-native';

import { radius, UI } from '@/styles/tokens';

/** Cor de sucesso proposta na doc 06 (ainda não existe em styles/tokens.ts). */
export const COR_SUCESSO = '#23643C';

export const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderRadius: radius.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  sucesso: {
    backgroundColor: '#E6F2EA',
    borderColor: COR_SUCESSO,
  },
  erro: {
    backgroundColor: '#FDECEA',
    borderColor: UI.error,
  },
  mensagem: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: UI.navy,
  },
});
