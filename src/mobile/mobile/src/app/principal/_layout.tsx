import { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { UI } from '@/styles/tokens';

export default function PrincipalLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: UI.teal,
        tabBarInactiveTintColor: UI.muted,
        tabBarStyle: {
          backgroundColor: UI.surface,
          borderTopColor: UI.border,
          height: 64,
          paddingTop: 6,
          paddingBottom: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color }) => (
            <SymbolView name="house.fill" tintColor={color} size={22} />
          ),
        }}
      />

      <Tabs.Screen
        name="explorar"
        options={{
          title: 'Explorar',
          tabBarIcon: ({ color }) => (
            <SymbolView name="magnifyingglass" tintColor={color} size={22} />
          ),
        }}
      />

      <Tabs.Screen
        name="mapa"
        options={{
          title: 'Mapa',
          tabBarIcon: ({ color }) => (
            <SymbolView name="map.fill" tintColor={color} size={22} />
          ),
        }}
      />

      <Tabs.Screen
        name="mensagens"
        options={{
          title: 'Mensagens',
          tabBarIcon: ({ color }) => (
            <SymbolView name="bubble.left.and.bubble.right.fill" tintColor={color} size={22} />
          ),
        }}
      />

      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color }) => (
            <SymbolView name="person.fill" tintColor={color} size={22} />
          ),
        }}
      />
    </Tabs>
  );
}