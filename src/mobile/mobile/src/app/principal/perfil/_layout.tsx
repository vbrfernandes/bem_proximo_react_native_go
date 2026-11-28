import { Stack } from "expo-router";

import { UI } from "@/styles/tokens";

export default function PerfilLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: UI.background },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="historico" />
    </Stack>
  );
}
