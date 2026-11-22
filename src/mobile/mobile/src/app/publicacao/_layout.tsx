import { Redirect, Slot } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { UI } from '@/styles/tokens';

/** Exige sessão para as telas de publicação (oferta, campanha e confirmação). */
export default function PublicacaoLayout() {
  const { sessao, carregando } = useSessao();

  if (carregando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: UI.background }}>
        <ActivityIndicator size="large" color={UI.teal} />
      </View>
    );
  }
  if (!sessao) return <Redirect href="/autenticacao/login" />;
  return <Slot />;
}
