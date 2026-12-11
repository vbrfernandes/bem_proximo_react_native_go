import { router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";

import {
  SessaoProvider,
  useSessao,
} from "@/modules/autenticacao/contexts/SessaoContext";
import { LocalizacaoProvider } from "@/modules/localizacao/LocalizacaoContext";
import { UI } from "@/styles/tokens";

function Navegacao() {
  const { sessao, carregando, sessaoEncerrada } = useSessao();

  useEffect(() => {
    if (!carregando && sessaoEncerrada) router.replace("/autenticacao/login");
  }, [carregando, sessaoEncerrada]);
  useEffect(() => {
    if (!carregando) void SplashScreen.hideAsync();
  }, [carregando]);

  if (carregando) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: UI.background,
          justifyContent: "center",
        }}
      >
        <ActivityIndicator size="large" color={UI.teal} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: UI.background },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="documentos/[tipo]" />
      <Stack.Screen name="autenticacao/recuperar-senha" />
      <Stack.Protected guard={!sessao}>
        <Stack.Screen name="boas-vindas" />
        <Stack.Screen name="autenticacao/login" />
        <Stack.Screen name="autenticacao/cadastro" />
        <Stack.Screen name="autenticacao/cadastro-pessoa-fisica" />
        <Stack.Screen name="autenticacao/cadastro-organizacao" />
        <Stack.Screen name="autenticacao/confirmar-email" />
      </Stack.Protected>
      <Stack.Protected guard={!!sessao}>
        <Stack.Screen name="principal" />
        <Stack.Screen name="autenticacao/permissao-localizacao" />
        <Stack.Screen name="perfil" />
        <Stack.Screen name="conversa/[id]" />
        <Stack.Screen name="publicacao" />
        <Stack.Screen name="instituicoes/[id]/index" />
        <Stack.Screen name="instituicoes/[id]/avaliar" />
        <Stack.Screen name="oportunidades/[tipo]/[id]" />
        <Stack.Screen name="oportunidades/[tipo]/[id]/denunciar" />
        <Stack.Screen name="doacoes/[id]/avaliar" />
        <Stack.Screen name="doacoes/[id]/confirmar" />
        <Stack.Screen name="doacao" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SessaoProvider>
      <LocalizacaoProvider>
        <StatusBar style="dark" />
        <Navegacao />
      </LocalizacaoProvider>
    </SessaoProvider>
  );
}
