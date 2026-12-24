import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { c } from '../../src/theme';

const tabs = [['index', 'Home', 'home'], ['workouts', 'Workouts', 'barbell'], ['library', 'Library', 'book'], ['progress', 'Progress', 'stats-chart'], ['profile', 'Profile', 'person']] as const;

export default function Layout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.main, tabBarInactiveTintColor: c.dim, tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line } }}>
      {tabs.map(([name, title, icon]) => <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color, size }) => <Ionicons name={icon} color={color as string} size={size} /> }} />)}
    </Tabs>
  );
}
