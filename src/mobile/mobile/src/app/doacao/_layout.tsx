
import { Stack } from 'expo-router';

export default function DoacaoLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="iniciar" />
      <Stack.Screen name="[id]" />
    </Stack>
  );
}
