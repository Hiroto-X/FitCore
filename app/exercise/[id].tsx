import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ExerciseAnimation } from '../../src/components/ExerciseAnimation';
import { MuscleMap } from '../../src/components/MuscleMap';
import { getExercise, getWorkoutsContaining } from '../../src/data';
import {
  difficultyLabel,
  equipmentLabel,
  formatPrescription,
  formatRest,
  typeLabel,
} from '../../src/exercise-utils';
import { c, radius, space } from '../../src/theme';
import { Badge, Empty, s } from '../../src/ui';

type DetailTab = 'animation' | 'muscles' | 'howto';

const DETAIL_TABS: { id: DetailTab; label: string }[] = [
  { id: 'animation', label: 'Animation' },
  { id: 'muscles', label: 'Muscles' },
  { id: 'howto', label: 'How to do' },
];

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState<DetailTab>('animation');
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

  const memberWorkouts = getWorkoutsContaining(exercise.id);

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={styles.content}
    >
      <View style={{ gap: space.s }}>
        <Text style={s.h1} selectable>
          {exercise.name}
        </Text>
        <View style={s.badgeRow}>
          <Badge label={typeLabel(exercise.type)} accent />
          <Badge label={formatPrescription(exercise)} accent />
          <Badge label={formatRest(exercise.defaultRestSeconds)} />
          <Badge label={difficultyLabel(exercise.difficulty)} />
          <Badge label={equipmentLabel(exercise.equipment)} />
        </View>
      </View>

      <View style={styles.segmented} accessibilityRole="tablist">
        {DETAIL_TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setActiveTab(tab.id)}
              style={[styles.segmentTab, selected && styles.segmentTabActive]}
            >
              <Text style={[styles.segmentLabel, selected && styles.segmentLabelActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {activeTab === 'animation' ? (
        <View style={styles.tabPanel}>
          <ExerciseAnimation
            exerciseId={exercise.id}
            exerciseName={exercise.name}
            type={exercise.type}
          />
          <View style={styles.infoBlock}>
            <Text style={styles.sectionLabel}>Quick summary</Text>
            <View style={styles.summaryRow}>
              <Text style={s.dim}>Default target</Text>
              <Text style={s.rowTitle}>{formatPrescription(exercise)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={s.dim}>Default rest</Text>
              <Text style={s.rowTitle}>{formatRest(exercise.defaultRestSeconds)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={s.dim}>Equipment</Text>
              <Text style={s.rowTitle}>{equipmentLabel(exercise.equipment)}</Text>
            </View>
          </View>
        </View>
      ) : null}

      {activeTab === 'muscles' ? (
        <View style={styles.tabPanel}>
          <Text style={styles.sectionLabel}>Focus area</Text>
          <MuscleMap
            primaryMuscles={exercise.primaryMuscles}
            secondaryMuscles={exercise.secondaryMuscles}
          />
          <View style={styles.infoBlock}>
            <Text style={styles.sectionLabel}>Common mistakes</Text>
            <View style={styles.list}>
              {exercise.commonMistakes.map((mistake, index) => (
                <View key={mistake} style={styles.stepRow}>
                  <View style={styles.stepBadge}>
                    <Text style={styles.stepBadgeText}>{index + 1}</Text>
                  </View>
                  <Text style={[s.body, { flex: 1 }]}>{mistake}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      ) : null}

      {activeTab === 'howto' ? (
        <View style={styles.tabPanel}>
          <View style={styles.infoBlock}>
            <Text style={styles.sectionLabel}>Instructions</Text>
            <View style={styles.list}>
              {exercise.instructions.map((step, index) => (
                <View key={step} style={styles.stepRow}>
                  <View style={styles.stepBadge}>
                    <Text style={styles.stepBadgeText}>{index + 1}</Text>
                  </View>
                  <Text style={[s.body, { flex: 1 }]}>{step}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.infoBlock}>
            <Text style={styles.sectionLabel}>Breathing</Text>
            <Text style={s.body}>{exercise.breathing}</Text>
          </View>

          <View style={styles.infoBlock}>
            <Text style={styles.sectionLabel}>Safety notes</Text>
            <View style={styles.list}>
              {exercise.safetyNotes.map((note) => (
                <View key={note} style={styles.bulletRow}>
                  <View style={styles.bulletDot} />
                  <Text style={[s.body, { flex: 1 }]}>{note}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.infoBlock}>
            <Text style={styles.sectionLabel}>Easier modification</Text>
            <Text style={s.body}>{exercise.easierModification}</Text>
          </View>
        </View>
      ) : null}

      {memberWorkouts.length > 0 ? (
        <View style={styles.infoBlock}>
          <Text style={styles.sectionLabel}>In these workouts</Text>
          <View>
            {memberWorkouts.map((workout, index) => (
              <Pressable
                key={workout.id}
                accessibilityRole="button"
                onPress={() => router.push(`/workout/${workout.id}`)}
                style={({ pressed }) => [
                  styles.workoutLink,
                  index < memberWorkouts.length - 1 && styles.dividerBottom,
                  pressed && { opacity: 0.7 },
                ]}
              >
                <View style={styles.workoutIconBox}>
                  <Ionicons name={workout.icon} size={18} color={c.main} />
                </View>
                <Text style={[s.rowTitle, { flex: 1 }]}>{workout.name}</Text>
                <Ionicons name="chevron-forward" size={18} color={c.iconMuted} />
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
    gap: space.l,
    paddingBottom: 48,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: c.surface,
    borderRadius: radius.pill,
    padding: 4,
    gap: 4,
  },
  segmentTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentTabActive: {
    backgroundColor: c.main,
  },
  segmentLabel: {
    color: c.dim,
    fontSize: 14,
    fontWeight: '600',
  },
  segmentLabelActive: {
    color: c.onMain,
    fontWeight: '700',
  },
  tabPanel: {
    gap: space.l,
  },
  infoBlock: {
    gap: space.s,
  },
  sectionLabel: {
    color: c.main,
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
  list: {
    gap: space.m,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.s,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: c.mainSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepBadgeText: {
    color: c.main,
    fontSize: 12,
    fontWeight: '700',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.s,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: c.main,
    marginTop: 8,
  },
  workoutLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingVertical: 12,
  },
  workoutIconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.s,
    backgroundColor: c.mainSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerBottom: {
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
});
