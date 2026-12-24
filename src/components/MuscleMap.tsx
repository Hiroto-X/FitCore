import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Body, { type ExtendedBodyPart } from 'react-native-body-highlighter';
import { c, radius, space } from '../theme';
import type { MuscleSlug } from '../types';

export interface MuscleMapProps {
  primaryMuscles: readonly MuscleSlug[];
  secondaryMuscles: readonly MuscleSlug[];
}

const MUSCLE_LABELS: Record<MuscleSlug, string> = {
  abs: 'Abs',
  adductors: 'Inner thighs',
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

export function MuscleMap({ primaryMuscles, secondaryMuscles }: MuscleMapProps) {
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

      <View style={styles.diagramCard}>
        <View style={styles.figuresRow}>
          <View style={styles.figureCol}>
            <Body
              data={data}
              side="front"
              scale={0.78}
              colors={[c.mainLight, c.main]}
              defaultFill={c.bodyBase}
              defaultStroke={c.bodyStroke}
              border={c.bodyStroke}
            />
            <Text style={styles.viewLabel}>Front</Text>
          </View>
          <View style={styles.figureCol}>
            <Body
              data={data}
              side="back"
              scale={0.78}
              colors={[c.mainLight, c.main]}
              defaultFill={c.bodyBase}
              defaultStroke={c.bodyStroke}
              border={c.bodyStroke}
            />
            <Text style={styles.viewLabel}>Back</Text>
          </View>
        </View>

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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: space.m,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.s,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: c.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  pillText: {
    color: c.text,
    fontSize: 13,
    fontWeight: '600',
  },
  diagramCard: {
    backgroundColor: c.surface,
    borderRadius: radius.l,
    paddingVertical: space.m,
    paddingHorizontal: space.s,
    gap: space.m,
    alignItems: 'center',
  },
  figuresRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    width: '100%',
  },
  figureCol: {
    alignItems: 'center',
    gap: space.xs,
  },
  viewLabel: {
    color: c.dim,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  legend: {
    flexDirection: 'row',
    gap: space.l,
    paddingTop: space.xs,
    borderTopWidth: 1,
    borderTopColor: c.line,
    width: '85%',
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendText: {
    color: c.dim,
    fontSize: 13,
    fontWeight: '500',
  },
});
