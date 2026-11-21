
import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { UI } from '@/styles/tokens';

export default function EditarPublicacaoLayout() {
  const { sessao, carregando } = useSessao();

  if (carregando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: UI.background }}>
        <ActivityIndicator size="large" color={UI.teal} />
      </View>
    );
  }

  if (!sessao) return <Redirect href="/autenticacao/login" />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: UI.background } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="[id]" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
