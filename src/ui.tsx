import { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { c, space } from './theme';
import { Workout, count, sectionSeconds, totalMinutes } from './data';

export function Screen({ children }: { children: ReactNode }) {
  const { top } = useSafeAreaInsets();
  return <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: space.m, paddingTop: top + space.m, gap: space.m }}>{children}</ScrollView>;
}

// Bar widths show each section's share of the workout time.
export function SectionBar({ w }: { w: Workout }) {
  return <View style={s.bar}>{w.sections.map((x, i) => <View key={x.name} style={{ flex: sectionSeconds(x), backgroundColor: w.color, opacity: i === 1 ? 1 : 0.4 }} />)}</View>;
}

export function WorkoutCard({ w }: { w: Workout }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/workout/${w.id}`)} style={({ pressed }) => [s.card, pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }]}>
      <View style={s.row}>
        <Ionicons name={w.icon} size={32} color={w.color} />
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{w.name}</Text>
          <Text style={s.dim}>{count(w)} exercises, about {totalMinutes(w)} min</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={c.dim} />
      </View>
      <SectionBar w={w} />
    </Pressable>
  );
}

export function Empty({ title, body }: { title: string; body: string }) {
  return <View style={s.card}><Text style={s.name}>{title}</Text><Text style={s.dim}>{body}</Text></View>;
}

export const s = StyleSheet.create({
  card: { backgroundColor: c.card, borderRadius: 18, borderWidth: 1, borderColor: c.line, padding: space.m, gap: space.s },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  bar: { flexDirection: 'row', height: 6, gap: 3, borderRadius: 3, overflow: 'hidden' },
  h1: { color: c.text, fontSize: 28, fontWeight: '800' },
  name: { color: c.text, fontSize: 17, fontWeight: '700' },
  dim: { color: c.dim, fontSize: 14, lineHeight: 20 },
});
