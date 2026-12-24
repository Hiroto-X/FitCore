import { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { c, space } from './theme';
import { Exercise, Workout, count, sectionSeconds, totalMinutes } from './data';
import { equipmentLabel, formatPrescription, typeLabel } from './exercise-utils';

export function Screen({ children }: { children: ReactNode }) {
  const { top } = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{ padding: space.m, paddingTop: top + space.m, paddingBottom: space.l, gap: space.m }}
    >
      {children}
    </ScrollView>
  );
}

// Bar widths show each section's share of the metadata-calculated workout time.
export function SectionBar({ w }: { w: Workout }) {
  return (
    <View style={s.bar}>
      {w.sections.map((x, i) => {
        const isLast = i === w.sections.length - 1;
        return (
          <View
            key={x.name}
            style={{ flex: Math.max(1, sectionSeconds(x, !isLast)), backgroundColor: w.color, opacity: i === 1 ? 1 : 0.4 }}
          />
        );
      })}
    </View>
  );
}

export function WorkoutCard({ w }: { w: Workout }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/workout/${w.id}`)}
      style={({ pressed }) => [s.card, pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }]}
    >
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

export function Empty({ title, body, actionLabel, onAction }: { title: string; body: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={s.card}>
      <Text style={s.name}>{title}</Text>
      <Text style={s.dim}>{body}</Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => [s.actionButton, pressed && { opacity: 0.75 }]}
        >
          <Text style={s.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Badge({ label, color }: { label: string; color?: string }) {
  return (
    <View style={[s.badge, color ? { borderColor: color } : null]}>
      <Text style={[s.badgeText, color ? { color } : null]}>{label}</Text>
    </View>
  );
}

export function Chip({
  label,
  selected,
  accentColor,
  onPress,
}: {
  label: string;
  selected: boolean;
  accentColor?: string;
  onPress: () => void;
}) {
  const activeBorder = accentColor ?? c.main;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        s.chip,
        selected && { backgroundColor: activeBorder, borderColor: activeBorder },
        pressed && { opacity: 0.8 },
      ]}
    >
      <Text style={[s.chipText, selected && { color: c.bg, fontWeight: '700' }]}>{label}</Text>
    </Pressable>
  );
}

export function ExerciseRow({
  exercise,
  accentColor,
  onPress,
}: {
  exercise: Exercise;
  accentColor?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.card, pressed && { opacity: 0.75, transform: [{ scale: 0.99 }] }]}
    >
      <View style={s.row}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={s.name}>{exercise.name}</Text>
          <View style={s.badgeRow}>
            <Badge label={typeLabel(exercise.type)} color={accentColor} />
            <Badge label={formatPrescription(exercise)} />
            {exercise.equipment !== 'none' ? <Badge label={equipmentLabel(exercise.equipment)} /> : null}
          </View>
          <Text style={s.dim} numberOfLines={1}>{exercise.muscles.join(' · ')}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={c.dim} />
      </View>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: c.card, borderRadius: 18, borderWidth: 1, borderColor: c.line, padding: space.m, gap: space.s },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  bar: { flexDirection: 'row', height: 6, gap: 3, borderRadius: 3, overflow: 'hidden' },
  h1: { color: c.text, fontSize: 28, fontWeight: '800' },
  h2: { color: c.text, fontSize: 18, fontWeight: '700' },
  name: { color: c.text, fontSize: 17, fontWeight: '700' },
  body: { color: c.text, fontSize: 15, lineHeight: 22 },
  dim: { color: c.dim, fontSize: 14, lineHeight: 20 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.line,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: c.bg,
  },
  badgeText: { color: c.dim, fontSize: 12, fontWeight: '600' },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.card,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipText: { color: c.text, fontSize: 13, fontWeight: '600' },
  actionButton: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: c.main,
  },
  actionText: { color: c.bg, fontSize: 14, fontWeight: '700' },
});
