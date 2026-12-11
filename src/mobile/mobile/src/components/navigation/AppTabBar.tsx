import { BottomTabBar, type BottomTabBarProps } from 'expo-router/js-tabs';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, useWindowDimensions, type ColorValue } from 'react-native';

import { UI } from '@/styles/tokens';
import { navigationMetrics as metrics } from '@/styles/navigation';

export const principalTabs = [
  { name: 'index', title: 'Início', icon: { ios: 'house', android: 'home', web: 'home' } },
  { name: 'explorar', title: 'Explorar', icon: { ios: 'magnifyingglass', android: 'search', web: 'search' } },
  { name: 'mapa', title: 'Mapa', icon: { ios: 'map', android: 'map', web: 'map' } },
  { name: 'mensagens', title: 'Mensagens', icon: { ios: 'bubble.left.and.bubble.right', android: 'chat', web: 'chat' } },
  { name: 'perfil', title: 'Perfil', icon: { ios: 'person', android: 'person', web: 'person' } },
] as const;

/** Mantém eventos, links, seleção e histórico no tab bar do próprio Expo Router. */
export function AppTabBar(props: BottomTabBarProps) {
  const { fontScale } = useWindowDimensions();
  const descriptors = Object.fromEntries(Object.entries(props.descriptors).map(([key, descriptor]) => {
    const tab = principalTabs.find((item) => item.name === descriptor.route.name);
    return [key, {
      ...descriptor,
      options: {
        ...descriptor.options,
        tabBarActiveTintColor: UI.orange,
        tabBarInactiveTintColor: UI.surface,
        tabBarLabelPosition: 'below-icon' as const,
        tabBarStyle: [styles.bar, {
          height: Math.max(metrics.tabBarHeight, 44 + 16 * fontScale),
          marginBottom: Math.max(props.insets.bottom, metrics.tabBarMargin),
        }],
        tabBarItemStyle: styles.item,
        tabBarLabelStyle: styles.label,
        ...(tab ? {
          title: tab.title,
          tabBarAccessibilityLabel: tab.title,
          tabBarLabel: ({ color }: { color: ColorValue }) => (
            <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.label, { color }]}>{tab.title}</Text>
          ),
          tabBarIcon: ({ color }: { color: ColorValue }) => (
            <SymbolView name={tab.icon} tintColor={color} size={metrics.tabIconSize} />
          ),
        } : {}),
      },
    }];
  }));

  // A reserva do indicador fica na margem externa, uma única vez.
  return <BottomTabBar {...props} descriptors={descriptors} insets={{ ...props.insets, bottom: 0 }} />;
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: UI.navigation,
    borderTopWidth: 0,
    borderRadius: metrics.tabBarRadius,
    marginHorizontal: metrics.tabBarMargin,
    paddingTop: 6,
    paddingBottom: 6,
  },
  item: { flex: 1, minWidth: 0, paddingHorizontal: 0 },
  label: { fontSize: 11, fontWeight: '700', textAlign: 'center', alignSelf: 'stretch', flexShrink: 1 },
});
