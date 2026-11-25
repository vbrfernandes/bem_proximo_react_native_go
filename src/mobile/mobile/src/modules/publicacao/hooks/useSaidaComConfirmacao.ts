import { useCallback, useEffect } from 'react';
import { Alert, BackHandler } from 'react-native';

import { sairDoFluxo } from '../navegacao';

/**
 * Sair do formulário pergunta antes de descartar o que foi preenchido.
 * Vale para o botão Voltar/Cancelar da tela e para o voltar do Android.
 * O gesto de voltar do iOS fica desligado nas rotas dos formulários.
 */
export function useSaidaComConfirmacao(alterado: boolean, bloqueado: boolean) {
  const pedirSaida = useCallback(() => {
    if (bloqueado) return;
    if (!alterado) {
      sairDoFluxo();
      return;
    }
    Alert.alert('Descartar publicação?', 'Os dados preenchidos ainda não foram publicados e serão perdidos.', [
      { text: 'Continuar editando', style: 'cancel' },
      { text: 'Descartar', style: 'destructive', onPress: sairDoFluxo },
    ]);
  }, [alterado, bloqueado]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      pedirSaida();
      return true;
    });
    return () => sub.remove();
  }, [pedirSaida]);

  return pedirSaida;
}
