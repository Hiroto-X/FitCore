import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Empty, ExerciseRow, PrimaryButton, SectionBar, s } from '../../src/ui';
import {
  count,
  getExercise,
  sectionSeconds,
  totalMinutes,
  workoutTotalSeconds,
  workouts,
} from '../../src/data';
import {
  equipmentLabel,
  exerciseRestSeconds,
  formatPrescription,
  formatRest,
  formatSecondsShort,
} from '../../src/exercise-utils';
import { c, space } from '../../src/theme';

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const w = workouts.find((x) => x.id === id);
  if (!w) {
    return (
      <View style={styles.notFound}>
        <Empty title="Workout not found" body="Go back and pick another." />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={styles.content}
    >
      <View style={{ gap: space.s }}>
        <Text style={s.h1}>{w.name}</Text>
        <Text style={s.dim}>
          {totalMinutes(w)} min ({formatSecondsShort(workoutTotalSeconds(w))}) · {count(w)} exercises in {w.sections.length} sections
        </Text>
        <SectionBar w={w} />
      </View>

      <View style={{ gap: space.xs }}>
        <PrimaryButton label="Start workout (coming in Phase 3B)" disabled />
        <Text style={[s.dim, { textAlign: 'center', fontSize: 12 }]}>
          The workout engine is ready; the guided player screen is next.
        </Text>
      </View>

      {w.sections.map((sec, sectionIndex) => {
        const isLastSection = sectionIndex === w.sections.length - 1;
        const secSeconds = sectionSeconds(sec, !isLastSection);
        return (
          <View key={sec.name} style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <Text style={s.h2}>{sec.name}</Text>
              <Text style={s.dim}>
                {sec.items.length} exercises · {formatSecondsShort(secSeconds)}
              </Text>
            </View>
            <View>
              {sec.items.map((item, itemIndex) => {
                const exercise = getExercise(item.exerciseId);
                if (!exercise) return null;
                const isFinalOverall = isLastSection && itemIndex === sec.items.length - 1;
                const rest = isFinalOverall ? 0 : exerciseRestSeconds(exercise, item);
                const parts = [formatPrescription(exercise, item)];
                if (!isFinalOverall) parts.push(formatRest(rest));
                if (exercise.equipment !== 'none') parts.push(equipmentLabel(exercise.equipment));

                return (
                  <ExerciseRow
                    key={`${sec.name}-${item.exerciseId}-${itemIndex}`}
                    exercise={exercise}
                    subtitle={parts.join(' · ')}
                    showDivider={itemIndex < sec.items.length - 1}
                    onPress={() => router.push(`/exercise/${exercise.id}`)}
                  />
                );
              })}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  notFound: {
    flex: 1,
    backgroundColor: c.bg,
    padding: space.m,
  },
  content: {
    padding: space.m,
    gap: space.l,
    paddingBottom: 48,
  },
  sectionBlock: {
    gap: space.xs,
  },
  sectionHeader: {
    gap: 2,
    paddingBottom: space.xs,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
});
