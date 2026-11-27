import { Redirect, Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { useSessao } from "@/modules/autenticacao/contexts/SessaoContext";
import { UI } from "@/styles/tokens";

/**
 * Exige sessão para as telas de publicação (oferta, campanha e confirmação).
 * Nos formulários, o gesto de voltar do iOS fica desligado: a saída passa pelo
 * Voltar/Cancelar da tela, que pergunta antes de descartar o que foi preenchido.
 */
export default function PublicacaoLayout() {
  const { sessao, carregando } = useSessao();

  if (carregando) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          backgroundColor: UI.background,
        }}
      >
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
      <Stack.Screen name="oferta" options={{ gestureEnabled: false }} />
      <Stack.Screen name="campanha" options={{ gestureEnabled: false }} />
      <Stack.Screen name="editar/[id]" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
