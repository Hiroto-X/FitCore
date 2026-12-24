import { ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { getThumbnailSource } from './animations';
import { c, radius, space } from './theme';
import { Exercise, Workout, count, sectionSeconds, totalMinutes } from './data';
import { equipmentLabel, formatPrescription, typeLabel } from './exercise-utils';

export function Screen({ children }: { children: ReactNode }) {
  const { top } = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{
        paddingHorizontal: space.m,
        paddingTop: top + space.m,
        paddingBottom: space.xl,
        gap: space.l,
      }}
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
            style={{
              flex: Math.max(1, sectionSeconds(x, !isLast)),
              backgroundColor: i === 1 ? c.main : c.mainLight,
            }}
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
      style={({ pressed }) => [s.workoutRow, pressed && { opacity: 0.7 }]}
    >
      <View style={s.workoutThumb}>
        <Ionicons name={w.icon} size={28} color={c.main} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={s.name}>{w.name}</Text>
        <Text style={s.dim}>
          {totalMinutes(w)} min · {count(w)} exercises
        </Text>
        <SectionBar w={w} />
      </View>
      <Ionicons name="chevron-forward" size={18} color={c.iconMuted} />
    </Pressable>
  );
}

export function Empty({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={s.card}>
      <Text style={s.name}>{title}</Text>
      <Text style={s.dim}>{body}</Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => [s.primaryButton, pressed && { backgroundColor: c.mainPressed }]}
        >
          <Text style={s.primaryButtonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  if (disabled || !onPress) {
    return (
      <View style={[s.primaryButton, s.disabledButton]}>
        <Text style={s.disabledButtonText}>{label}</Text>
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.primaryButton, pressed && { backgroundColor: c.mainPressed }]}
    >
      <Text style={s.primaryButtonText}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, accent = false }: { label: string; accent?: boolean }) {
  return (
    <View style={[s.badge, accent && { backgroundColor: c.mainSoft }]}>
      <Text style={[s.badgeText, accent && { color: c.main }]}>{label}</Text>
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        s.chip,
        selected && { backgroundColor: c.main, borderColor: c.main },
        pressed && { opacity: 0.8 },
      ]}
    >
      <Text style={[s.chipText, selected && { color: c.onMain, fontWeight: '700' }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ExerciseThumbnail({ exercise }: { exercise: Exercise }) {
  const thumb = getThumbnailSource(exercise.id);
  if (thumb) {
    return (
      <View style={s.thumb}>
        <Image source={thumb} style={s.thumbImage} resizeMode="contain" />
      </View>
    );
  }
  const icon =
    exercise.type === 'repetition'
      ? 'repeat'
      : exercise.type === 'time'
        ? 'timer-outline'
        : 'body-outline';
  return (
    <View style={s.thumb}>
      <Ionicons name={icon} size={22} color={c.iconMuted} />
    </View>
  );
}

export function ExerciseRow({
  exercise,
  subtitle,
  onPress,
  showDivider = true,
}: {
  exercise: Exercise;
  subtitle?: string;
  onPress: () => void;
  showDivider?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        s.listRow,
        showDivider && s.dividerBottom,
        pressed && { backgroundColor: c.surface },
      ]}
    >
      <ExerciseThumbnail exercise={exercise} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={s.rowTitle}>{exercise.name}</Text>
        <Text style={s.dim} numberOfLines={1}>
          {subtitle ??
            `${typeLabel(exercise.type)} · ${formatPrescription(exercise)}${
              exercise.equipment !== 'none' ? ` · ${equipmentLabel(exercise.equipment)}` : ''
            }`}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={c.iconMuted} />
    </Pressable>
  );
}

export const s = StyleSheet.create({
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.l,
    padding: space.m,
    gap: space.s,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
  },
  workoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingVertical: space.m,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
  workoutThumb: {
    width: 64,
    height: 64,
    borderRadius: radius.m,
    backgroundColor: c.mainSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingVertical: 12,
  },
  dividerBottom: {
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: radius.m,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  bar: {
    flexDirection: 'row',
    height: 4,
    gap: 3,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 4,
  },
  h1: {
    color: c.text,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  h2: {
    color: c.text,
    fontSize: 18,
    fontWeight: '700',
  },
  name: {
    color: c.text,
    fontSize: 17,
    fontWeight: '700',
  },
  rowTitle: {
    color: c.text,
    fontSize: 16,
    fontWeight: '700',
  },
  body: {
    color: c.text,
    fontSize: 15,
    lineHeight: 22,
  },
  dim: {
    color: c.dim,
    fontSize: 14,
    lineHeight: 20,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  badge: {
    borderRadius: radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
    backgroundColor: c.surface,
  },
  badgeText: {
    color: c.dim,
    fontSize: 12,
    fontWeight: '600',
  },
  chip: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.bg,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  chipText: {
    color: c.dim,
    fontSize: 14,
    fontWeight: '600',
  },
  primaryButton: {
    width: '100%',
    minHeight: 52,
    borderRadius: radius.pill,
    backgroundColor: c.main,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.l,
    paddingVertical: 14,
    marginTop: 4,
  },
  primaryButtonText: {
    color: c.onMain,
    fontSize: 16,
    fontWeight: '700',
  },
  disabledButton: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
  },
  disabledButtonText: {
    color: c.dim,
    fontSize: 15,
    fontWeight: '600',
  },
});
