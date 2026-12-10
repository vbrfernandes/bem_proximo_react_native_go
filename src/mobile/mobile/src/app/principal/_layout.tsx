import { Tabs } from 'expo-router';

import { AppTabBar, principalTabs } from '@/components/navigation/AppTabBar';

export default function PrincipalLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <AppTabBar {...props} />}>
      {principalTabs.map(({ name, title }) => (
        <Tabs.Screen key={name} name={name} options={{ title }} />
      ))}
    </Tabs>
  );
}
