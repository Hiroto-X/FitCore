import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ExerciseAnimation } from '../../src/components/ExerciseAnimation';
import { categoryMap, getExercise, getWorkoutsContaining } from '../../src/data';
import {
  difficultyLabel,
  equipmentLabel,
  formatPrescription,
  formatRest,
  typeLabel,
} from '../../src/exercise-utils';
import { c, space } from '../../src/theme';
import { Badge, Empty, s } from '../../src/ui';

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const exercise = id ? getExercise(id) : undefined;

  if (!exercise) {
    return (
      <View style={styles.notFound}>
        <Empty
          title="Exercise not found"
          body="Go back to the library and pick another exercise."
        />
      </View>
    );
  }

  const primaryCategory = exercise.categories[0];
  const accentColor = primaryCategory ? categoryMap[primaryCategory].color : c.main;
  const memberWorkouts = getWorkoutsContaining(exercise.id);

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={styles.content}
    >
      <ExerciseAnimation
        exerciseId={exercise.id}
        exerciseName={exercise.name}
        type={exercise.type}
        accentColor={accentColor}
      />

      <View style={{ gap: space.s }}>
        <Text style={s.h1} selectable>{exercise.name}</Text>
        <View style={s.badgeRow}>
          <Badge label={typeLabel(exercise.type)} color={accentColor} />
          <Badge label={formatPrescription(exercise)} color={accentColor} />
          <Badge label={formatRest(exercise.defaultRestSeconds)} />
          <Badge label={difficultyLabel(exercise.difficulty)} />
          <Badge label={equipmentLabel(exercise.equipment)} />
        </View>
      </View>

      <View style={s.card}>
        <Text style={[s.h2, { color: accentColor }]}>Muscles worked</Text>
        <Text style={s.body}>{exercise.muscles.join(' · ')}</Text>
      </View>

      <View style={s.card}>
        <Text style={[s.h2, { color: accentColor }]}>Instructions</Text>
        <View style={styles.list}>
          {exercise.instructions.map((step, index) => (
            <View key={step} style={styles.stepRow}>
              <View style={[styles.stepNumber, { borderColor: accentColor }]}>
                <Text style={[styles.stepNumberText, { color: accentColor }]}>{index + 1}</Text>
              </View>
              <Text style={[s.body, { flex: 1 }]}>{step}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={s.card}>
        <View style={styles.headingRow}>
          <Ionicons name="leaf-outline" size={18} color={accentColor} />
          <Text style={[s.h2, { color: accentColor }]}>Breathing</Text>
        </View>
        <Text style={s.body}>{exercise.breathing}</Text>
      </View>

      <View style={s.card}>
        <View style={styles.headingRow}>
          <Ionicons name="alert-circle-outline" size={18} color={accentColor} />
          <Text style={[s.h2, { color: accentColor }]}>Common mistakes</Text>
        </View>
        <View style={styles.list}>
          {exercise.commonMistakes.map((mistake) => (
            <View key={mistake} style={styles.bulletRow}>
              <Text style={[styles.bullet, { color: accentColor }]}>•</Text>
              <Text style={[s.body, { flex: 1 }]}>{mistake}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={s.card}>
        <View style={styles.headingRow}>
          <Ionicons name="shield-checkmark-outline" size={18} color={accentColor} />
          <Text style={[s.h2, { color: accentColor }]}>Safety notes</Text>
        </View>
        <View style={styles.list}>
          {exercise.safetyNotes.map((note) => (
            <View key={note} style={styles.bulletRow}>
              <Text style={[styles.bullet, { color: accentColor }]}>•</Text>
              <Text style={[s.body, { flex: 1 }]}>{note}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={s.card}>
        <View style={styles.headingRow}>
          <Ionicons name="trending-down-outline" size={18} color={accentColor} />
          <Text style={[s.h2, { color: accentColor }]}>Easier modification</Text>
        </View>
        <Text style={s.body}>{exercise.easierModification}</Text>
      </View>

      {memberWorkouts.length > 0 ? (
        <View style={s.card}>
          <Text style={[s.h2, { color: accentColor }]}>In these workouts</Text>
          <View style={styles.list}>
            {memberWorkouts.map((workout) => (
              <Pressable
                key={workout.id}
                accessibilityRole="button"
                onPress={() => router.push(`/workout/${workout.id}`)}
                style={({ pressed }) => [styles.workoutLink, pressed && { opacity: 0.7 }]}
              >
                <Ionicons name={workout.icon} size={20} color={workout.color} />
                <Text style={[s.body, { flex: 1 }]}>{workout.name}</Text>
                <Ionicons name="chevron-forward" size={18} color={c.dim} />
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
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
    gap: space.m,
    paddingBottom: 48,
  },
  list: {
    gap: space.s,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.s,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumberText: {
    fontSize: 12,
    fontWeight: '700',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.s,
  },
  bullet: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
  },
  workoutLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingVertical: 6,
  },
});
