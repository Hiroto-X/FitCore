import { ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { getThumbnailSource } from './animations';
import { workoutCovers } from './covers';
import { WeekDay } from './date-utils';
import { c, radius, space, type as t } from './theme';
import { Exercise, Workout, count, sectionSeconds, totalMinutes } from './data';
import { equipmentLabel, formatPrescription, typeLabel } from './exercise-utils';

export function Screen({ children }: { children: ReactNode }) {
  const { top } = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{
        paddingHorizontal: space.page,
        paddingTop: top + space.xl,
        paddingBottom: space.section,
        gap: space.xl,
      }}
    >
      {children}
    </ScrollView>
  );
}

/** Three-part proportional Warm-up / Main / Cool-down bar from metadata durations. */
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
              borderRadius: radius.pill,
            }}
          />
        );
      })}
    </View>
  );
}

/** Weekly date strip highlighting completed days with a gold circle and supporting date selection. */
export function WeekStrip({
  days,
  bordered = true,
  completedKeys,
  selectedKey,
  onSelectDay,
}: {
  days: WeekDay[];
  bordered?: boolean;
  completedKeys?: ReadonlySet<string>;
  selectedKey?: string | null;
  onSelectDay?: (key: string) => void;
}) {
  return (
    <View style={[s.weekStrip, bordered && s.cardBorder]}>
      {days.map((day) => {
        const hasActivity = completedKeys?.has(day.key) ?? false;
        const isSelected = selectedKey === day.key;
        const content = (
          <>
            <Text
              style={[
                s.weekLetter,
                (day.isToday || isSelected) && { color: c.primary, fontWeight: '700' },
              ]}
            >
              {day.letter}
            </Text>
            <View
              style={[
                s.weekCircle,
                hasActivity && { backgroundColor: c.gold },
                !hasActivity && day.isToday && { backgroundColor: c.main },
                isSelected && {
                  borderWidth: 2,
                  borderColor: c.main,
                },
              ]}
            >
              <Text
                style={[
                  s.weekNum,
                  hasActivity && { color: c.onGold, fontWeight: '700' },
                  !hasActivity && day.isToday && { color: c.onMain, fontWeight: '700' },
                ]}
              >
                {day.dayOfMonth}
              </Text>
            </View>
            <View
              style={[
                s.weekDot,
                hasActivity && { backgroundColor: c.gold },
                !hasActivity && day.isToday && { backgroundColor: c.mainLight },
              ]}
            />
          </>
        );

        if (onSelectDay) {
          return (
            <Pressable
              key={day.key}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${day.key}${hasActivity ? ', workout completed' : ''}`}
              onPress={() => onSelectDay(day.key)}
              style={s.weekCol}
            >
              {content}
            </Pressable>
          );
        }

        return (
          <View key={day.key} style={s.weekCol}>
            {content}
          </View>
        );
      })}
    </View>
  );
}

/** Large Stitch-style workout card with cover image, meta, chevron, and section balance bar. */
export function WorkoutCard({ w }: { w: Workout }) {
  const cover = workoutCovers[w.id];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/workout/${w.id}`)}
      style={({ pressed }) => [s.workoutCard, pressed && { opacity: 0.85 }]}
    >
      <View style={s.workoutCover}>
        {cover ? (
          <Image source={cover} style={s.coverImage} resizeMode="cover" />
        ) : (
          <Ionicons name={w.icon} size={48} color={c.primary} />
        )}
      </View>
      <View style={s.workoutHeader}>
        <View style={{ flex: 1, gap: space.xs }}>
          <Text style={s.titleLg}>{w.name}</Text>
          <Text style={s.dimTabular}>
            {totalMinutes(w)} min · {count(w)} exercises
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={c.dim} />
      </View>
      <SectionBar w={w} />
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
      <Text style={s.titleLg}>{title}</Text>
      <Text style={s.dim}>{body}</Text>
      {actionLabel && onAction ? (
        <PrimaryButton label={actionLabel} onPress={onAction} />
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
    <View style={[s.badge, accent && { backgroundColor: c.secondaryContainer }]}>
      <Text style={[s.badgeText, accent && { color: c.onSecondaryContainer }]}>{label}</Text>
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
        selected && s.chipSelected,
        pressed && !selected && { backgroundColor: c.surface },
      ]}
    >
      <Text style={[s.chipText, selected && s.chipTextSelected]}>{label}</Text>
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
      <Ionicons name={icon} size={22} color={c.primary} />
    </View>
  );
}

export function ExerciseRow({
  exercise,
  subtitle,
  onPress,
  showDivider = true,
  monoSubtitle = false,
}: {
  exercise: Exercise;
  subtitle?: string;
  onPress: () => void;
  showDivider?: boolean;
  monoSubtitle?: boolean;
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
      <View style={{ flex: 1, gap: space.xs }}>
        <Text style={s.titleMd}>{exercise.name}</Text>
        <Text style={monoSubtitle ? s.dimTabular : s.dim} numberOfLines={1}>
          {subtitle ??
            `${typeLabel(exercise.type)} · ${formatPrescription(exercise)}${
              exercise.equipment !== 'none' ? ` · ${equipmentLabel(exercise.equipment)}` : ''
            }`}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={c.dim} />
    </Pressable>
  );
}

export const s = StyleSheet.create({
  card: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.l,
    gap: space.s,
  },
  cardBorder: {
    borderWidth: 1,
    borderColor: c.line,
  },
  weekStrip: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    padding: space.m,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekCol: {
    flex: 1,
    alignItems: 'center',
    gap: space.xs,
    paddingVertical: space.xs,
  },
  weekLetter: {
    ...t.labelSm,
    color: c.dim,
  },
  weekCircle: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekNum: {
    ...t.labelMd,
    color: c.text,
    fontVariant: ['tabular-nums'],
  },
  weekDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'transparent',
  },
  workoutCard: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.l,
    gap: space.m,
  },
  workoutCover: {
    width: '100%',
    height: 176,
    borderRadius: radius.md,
    backgroundColor: c.mainSoft,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  workoutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.l,
    paddingVertical: space.m,
  },
  dividerBottom: {
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    backgroundColor: c.mainSoft,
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
    height: 6,
    gap: space.xs,
    width: '100%',
  },
  h1: {
    ...t.headlineLg,
    color: c.text,
  },
  displayMobile: {
    ...t.displayMobile,
    color: c.text,
  },
  h2: {
    ...t.headlineMd,
    color: c.text,
  },
  titleLg: {
    ...t.titleLg,
    color: c.text,
  },
  titleMd: {
    ...t.titleMd,
    color: c.text,
  },
  rowTitle: {
    ...t.titleMd,
    color: c.text,
  },
  body: {
    ...t.bodyLg,
    color: c.text,
  },
  dim: {
    ...t.bodyMd,
    color: c.dim,
  },
  dimTabular: {
    ...t.bodyMd,
    color: c.dim,
    fontVariant: ['tabular-nums'],
  },
  labelMd: {
    ...t.labelMd,
    color: c.dim,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.s,
  },
  badge: {
    borderRadius: radius.pill,
    paddingHorizontal: space.m,
    paddingVertical: 5,
    backgroundColor: c.surface,
  },
  badgeText: {
    ...t.labelSm,
    color: c.dim,
  },
  chip: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.card,
    paddingHorizontal: space.l,
    paddingVertical: space.s,
  },
  chipSelected: {
    backgroundColor: c.main,
    borderColor: c.main,
  },
  chipText: {
    ...t.labelMd,
    color: c.dim,
  },
  chipTextSelected: {
    color: c.onMain,
    fontWeight: '600',
  },
  primaryButton: {
    width: '100%',
    minHeight: 52,
    borderRadius: radius.pill,
    backgroundColor: c.main,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
    paddingVertical: space.m,
  },
  primaryButtonText: {
    ...t.labelLg,
    color: c.onMain,
  },
  disabledButton: {
    backgroundColor: c.surfaceContainer,
  },
  disabledButtonText: {
    ...t.labelLg,
    color: c.dim,
  },
});
