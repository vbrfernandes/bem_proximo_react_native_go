import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useSessao } from '@/modules/autenticacao/contexts/SessaoContext';
import { UI } from '@/styles/tokens';

/** Fluxo C · Publicar (telas 19 a 23): só para quem está logado. */
export default function PublicarLayout() {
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
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: UI.background },
      }}
    >
      {/*
        No formulário, o gesto de voltar do iOS sairia sem perguntar se a pessoa
        quer descartar o que preencheu. Sem o gesto, a saída passa pelo botão
        Voltar/Cancelar da tela, que confirma antes (o Android usa o BackHandler).
      */}
      <Stack.Screen name="necessidade" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
