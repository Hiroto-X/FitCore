import { useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Body, { type ExtendedBodyPart } from 'react-native-body-highlighter';
import { c, radius, space, type as t } from '../theme';
import type { MuscleSlug } from '../types';

export interface MuscleMapProps {
  primaryMuscles: readonly MuscleSlug[];
  secondaryMuscles: readonly MuscleSlug[];
}

const MUSCLE_LABELS: Record<MuscleSlug, string> = {
  abs: 'Abs',
  adductors: 'Adductors',
  ankles: 'Ankles',
  biceps: 'Biceps',
  calves: 'Calves',
  chest: 'Chest',
  deltoids: 'Shoulders',
  feet: 'Feet',
  forearm: 'Forearms',
  gluteal: 'Glutes',
  hair: 'Hair',
  hamstring: 'Hamstrings',
  hands: 'Hands',
  head: 'Head',
  knees: 'Knees',
  'lower-back': 'Lower back',
  neck: 'Neck',
  obliques: 'Obliques',
  quadriceps: 'Quadriceps',
  tibialis: 'Shins',
  trapezius: 'Traps',
  triceps: 'Triceps',
  'upper-back': 'Upper back',
};

/**
 * Reusable front + back muscle diagram using react-native-body-highlighter.
 * Colors come exclusively from src/theme.ts with thin white anatomical gaps.
 */
export function MuscleMap({ primaryMuscles, secondaryMuscles }: MuscleMapProps) {
  const { width } = useWindowDimensions();
  // Each Body SVG base width is ~200px at scale=1; fit two large figures cleanly with horizontal padding.
  const availablePerFigure = Math.max(130, (width - space.page * 2 - space.s) / 2);
  const scale = Math.min(1.02, Math.max(0.76, availablePerFigure / 190));

  const data = useMemo<ExtendedBodyPart[]>(() => {
    const primarySet = new Set(primaryMuscles);
    const items: ExtendedBodyPart[] = [];
    for (const slug of secondaryMuscles) {
      if (!primarySet.has(slug)) {
        items.push({ slug, intensity: 1 });
      }
    }
    for (const slug of primaryMuscles) {
      items.push({ slug, intensity: 2 });
    }
    return items;
  }, [primaryMuscles, secondaryMuscles]);

  const uniqueSecondary = useMemo(
    () => secondaryMuscles.filter((slug) => !primaryMuscles.includes(slug)),
    [primaryMuscles, secondaryMuscles],
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionLabel}>Focus area</Text>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: c.main }]} />
            <Text style={styles.legendText}>Primary</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: c.mainLight }]} />
            <Text style={styles.legendText}>Secondary</Text>
          </View>
        </View>
      </View>

      <View style={styles.pillRow}>
        {primaryMuscles.map((slug) => (
          <View key={`p-${slug}`} style={styles.pill}>
            <View style={[styles.dot, { backgroundColor: c.main }]} />
            <Text style={styles.pillText}>{MUSCLE_LABELS[slug]}</Text>
          </View>
        ))}
        {uniqueSecondary.map((slug) => (
          <View key={`s-${slug}`} style={styles.pill}>
            <View style={[styles.dot, { backgroundColor: c.mainLight }]} />
            <Text style={styles.pillText}>{MUSCLE_LABELS[slug]}</Text>
          </View>
        ))}
      </View>

      <View style={styles.figuresRow}>
        <View style={styles.figureCol}>
          <Body
            data={data}
            side="front"
            scale={scale}
            colors={[c.mainLight, c.main]}
            defaultFill={c.bodyBase}
            defaultStroke={c.bodyStroke}
            defaultStrokeWidth={1.2}
            border={c.bodyStroke}
          />
          <Text style={styles.viewLabel}>Front</Text>
        </View>
        <View style={styles.figureCol}>
          <Body
            data={data}
            side="back"
            scale={scale}
            colors={[c.mainLight, c.main]}
            defaultFill={c.bodyBase}
            defaultStroke={c.bodyStroke}
            defaultStrokeWidth={1.2}
            border={c.bodyStroke}
          />
          <Text style={styles.viewLabel}>Back</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: space.m,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.s,
  },
  sectionLabel: {
    ...t.labelLg,
    color: c.primary,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  legendText: {
    ...t.labelSm,
    color: c.dim,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.s,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    backgroundColor: c.surface,
    borderRadius: radius.pill,
    paddingHorizontal: space.m,
    paddingVertical: 5,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  pillText: {
    ...t.labelMd,
    color: c.text,
  },
  figuresRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-start',
    paddingVertical: space.xs,
    gap: space.s,
  },
  figureCol: {
    flex: 1,
    alignItems: 'center',
    gap: space.xs,
  },
  viewLabel: {
    ...t.labelSm,
    color: c.dim,
  },
});
