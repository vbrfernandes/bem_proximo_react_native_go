import { useState } from 'react';
import { Alert, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { supabase } from '@/modules/autenticacao/services/supabaseClient';
import { UI } from '@/styles/tokens';

import PerfilScreen from './PerfilScreen';

/** Mantém o PerfilScreen intacto para conviver com a PR #210. */
export default function PerfilComLogout() {
  const [saindo, setSaindo] = useState(false);

  async function sair() {
    if (saindo) return;
    setSaindo(true);
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) {
        Alert.alert('Não foi possível sair', 'Verifique sua conexão e tente novamente.');
      }
      // O evento SIGNED_OUT atualiza a navegação protegida.
    } catch {
      Alert.alert('Não foi possível sair', 'Tente novamente.');
    } finally {
      setSaindo(false);
    }
  }

  function confirmarSaida() {
    Alert.alert('Sair da conta', 'Deseja encerrar sua sessão neste dispositivo?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => void sair() },
    ]);
  }

  return (
    <View style={{ flex: 1, backgroundColor: UI.background }}>
      <View style={{ flex: 1 }}><PerfilScreen /></View>
      <View style={{ paddingHorizontal: 22, paddingVertical: 12 }}>
        <AppButton
          title={saindo ? 'Saindo…' : 'Sair da conta'}
          variant="outline"
          disabled={saindo}
          onPress={confirmarSaida}
        />
      </View>
    </View>
  );
}
