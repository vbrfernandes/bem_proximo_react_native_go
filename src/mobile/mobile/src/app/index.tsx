import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { UI } from '@/styles/tokens';

export default function Index() {
  const { sessao, carregando, sessaoEncerrada } = useSessao();

  if (carregando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: UI.background }}>
        <ActivityIndicator size="large" color={UI.teal} />
      </View>
    );
  }

  return <Redirect href={sessao ? '/principal' : sessaoEncerrada ? '/autenticacao/login' : '/boas-vindas'} />;
}
