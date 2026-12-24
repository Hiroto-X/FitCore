import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { c, type as t } from '../../src/theme';

const tabs = [
  ['index', 'Home', 'home', 'home-outline'],
  ['workouts', 'Workouts', 'barbell', 'barbell-outline'],
  ['library', 'Library', 'book', 'book-outline'],
  ['progress', 'Progress', 'stats-chart', 'stats-chart-outline'],
  ['profile', 'Profile', 'person', 'person-outline'],
] as const;

export default function Layout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.dim,
        tabBarStyle: {
          backgroundColor: c.card,
          borderTopColor: c.line,
          borderTopWidth: 1,
          paddingTop: 6,
          paddingBottom: 10,
          height: 68,
        },
        tabBarLabelStyle: {
          ...t.labelSm,
        },
      }}
    >
      {tabs.map(([name, title, activeIcon, inactiveIcon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? activeIcon : inactiveIcon}
                color={color as string}
                size={24}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
