
import { useState } from 'react';
import { Alert } from 'react-native';

import { supabase } from '@/modules/autenticacao/services/supabaseClient';

import PerfilScreen from './PerfilScreen';

export default function PerfilComLogout() {
  const [saindo, setSaindo] = useState(false);

  async function sair() {
    if (saindo) return;

    setSaindo(true);

    try {
      const { error } = await supabase.auth.signOut({
        scope: 'local',
      });

      if (error) {
        Alert.alert(
          'Não foi possível sair',
          'Verifique sua conexão e tente novamente.',
        );
      }

      // O evento SIGNED_OUT atualiza a navegação protegida.
    } catch {
      Alert.alert(
        'Não foi possível sair',
        'Tente novamente.',
      );
    } finally {
      setSaindo(false);
    }
  }

  function confirmarSaida() {
    Alert.alert(
      'Sair da conta',
      'Deseja encerrar sua sessão neste dispositivo?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: () => void sair(),
        },
      ],
    );
  }

  return (
    <PerfilScreen
      onSair={confirmarSaida}
      saindo={saindo}
    />
  );
}
