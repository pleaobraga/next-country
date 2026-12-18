import { Tabs } from 'expo-router';
import { CircleCheck, Globe, List, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fontFamilies } from '@/theme/tokens';
import { TAB_BAR_HEIGHT } from '@/ui/layout';

import { TabBarButton } from './TabBarButton';
import { TabBarVisibilityContext } from './TabBarVisibility';

const tabs: { name: string; title: string; icon: LucideIcon }[] = [
  { name: 'index', title: 'Mapa', icon: Globe },
  { name: 'paises', title: 'Países', icon: List },
  { name: 'vistos', title: 'Vistos', icon: CircleCheck },
];

/** The three tabs of the app, styled after the bottom bar of the approved screens. */
export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  const [hidden, setHidden] = useState(false);
  return (
    <TabBarVisibilityContext.Provider value={setHidden}>
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.background },
          tabBarVariant: 'uikit',
          tabBarLabelPosition: 'below-icon',
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarButton: (props) => <TabBarButton {...props} />,
          tabBarStyle: {
            display: hidden ? 'none' : 'flex',
            // A custom height replaces the navigator's own, so the system inset is added here.
            height: TAB_BAR_HEIGHT + bottom,
            paddingBottom: bottom,
            backgroundColor: colors.tabBar,
            borderTopWidth: 1,
            borderTopColor: colors.lineSoft,
          },
          tabBarLabel: ({ focused, color, children }) => (
            <Text
              numberOfLines={1}
              style={{
                color,
                fontFamily: focused ? fontFamilies.semiBold : fontFamilies.medium,
                fontSize: 12,
                marginTop: 3,
              }}
            >
              {children}
            </Text>
          ),
        }}
      >
        {tabs.map(({ name, title, icon: TabIcon }) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title,
              tabBarIcon: ({ color }) => <TabIcon size={22} color={String(color)} />,
            }}
          />
        ))}
      </Tabs>
    </TabBarVisibilityContext.Provider>
  );
}
