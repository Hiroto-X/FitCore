import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ExerciseAnimation } from '../../src/components/ExerciseAnimation';
import { MuscleMap } from '../../src/components/MuscleMap';
import { getExercise, getWorkoutsContaining, workouts } from '../../src/data';
import {
  difficultyLabel,
  equipmentLabel,
  formatPrescription,
  formatRest,
  typeLabel,
} from '../../src/exercise-utils';
import { c, radius, space, type as t } from '../../src/theme';
import { Empty, PrimaryButton, s } from '../../src/ui';

type DetailTab = 'animation' | 'muscle' | 'howto';

const DETAIL_TABS: { id: DetailTab; label: string }[] = [
  { id: 'animation', label: 'Animation' },
  { id: 'muscle', label: 'Muscle' },
  { id: 'howto', label: 'How to do' },
];

export default function ExerciseDetail() {
  const { id, workoutId, pos } = useLocalSearchParams<{
    id: string;
    workoutId?: string;
    pos?: string;
  }>();
  const { top, bottom } = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<DetailTab>('animation');

  const exercise = id ? getExercise(id) : undefined;
  const workoutItems = useMemo(() => {
    if (!workoutId) return [];
    const w = workouts.find((x) => x.id === workoutId);
    if (!w) return [];
    return w.sections.flatMap((sec) => sec.items);
  }, [workoutId]);

  const parsedPos = pos !== undefined ? Number(pos) : -1;
  const hasWorkoutNav =
    workoutItems.length > 0 &&
    Number.isInteger(parsedPos) &&
    parsedPos >= 0 &&
    parsedPos < workoutItems.length;

  const currentWorkoutItem = hasWorkoutNav ? workoutItems[parsedPos] : undefined;
  const canGoPrev = hasWorkoutNav && parsedPos > 0;
  const canGoNext = hasWorkoutNav && parsedPos < workoutItems.length - 1;

  const goToIndex = (nextIndex: number) => {
    const nextItem = workoutItems[nextIndex];
    if (!nextItem || !workoutId) return;
    router.replace({
      pathname: '/exercise/[id]',
      params: { id: nextItem.exerciseId, workoutId, pos: String(nextIndex) },
    });
  };

  if (!exercise) {
    return (
      <View style={[styles.backdrop, { paddingTop: top + space.xl }]}>
        <View style={styles.sheet}>
          <View style={styles.notFoundBody}>
            <Empty
              title="Exercise not found"
              body="Go back and pick another exercise."
              actionLabel="Close"
              onAction={() => router.back()}
            />
          </View>
        </View>
      </View>
    );
  }

  const memberWorkouts = getWorkoutsContaining(exercise.id);

  return (
    <View style={[styles.backdrop, { paddingTop: top + space.xl }]}>
      <View style={styles.sheet}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={[s.h1, { flex: 1 }]} selectable>
              {exercise.name}
            </Text>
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

              <View style={styles.metaList}>
                <View style={styles.summaryRow}>
                  <Text style={styles.sectionLabel}>
                    {exercise.type === 'repetition' ? 'Target' : 'Duration'}
                  </Text>
                  <Text style={styles.summaryValue}>
                    {formatPrescription(exercise, currentWorkoutItem)}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.dimLabel}>Rest</Text>
                  <Text style={styles.dimValue}>
                    {formatRest(currentWorkoutItem?.restSeconds ?? exercise.defaultRestSeconds)}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.dimLabel}>Type · Level</Text>
                  <Text style={styles.dimValue}>
                    {typeLabel(exercise.type)} · {difficultyLabel(exercise.difficulty)}
                  </Text>
                </View>
                <View style={[styles.summaryRow, styles.summaryRowLast]}>
                  <Text style={styles.dimLabel}>Equipment</Text>
                  <Text style={styles.dimValue}>{equipmentLabel(exercise.equipment)}</Text>
                </View>
              </View>

              <View style={styles.infoBlock}>
                <Text style={styles.sectionLabel}>Instructions</Text>
                {exercise.instructions.slice(0, 2).map((step) => (
                  <Text key={step} style={s.body}>
                    {step}
                  </Text>
                ))}
              </View>
            </View>
          ) : null}

          {activeTab === 'muscle' ? (
            <View style={styles.tabPanel}>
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
                          <Ionicons name={workout.icon} size={18} color={c.primary} />
                        </View>
                        <Text style={[s.titleMd, { flex: 1 }]}>{workout.name}</Text>
                        <Ionicons name="chevron-forward" size={18} color={c.dim} />
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          ) : null}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(space.l, bottom + space.m) }]}>
          {hasWorkoutNav ? (
            <View style={styles.pager}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous exercise"
                disabled={!canGoPrev}
                onPress={() => goToIndex(parsedPos - 1)}
                style={[
                  styles.pagerButton,
                  canGoPrev ? styles.pagerButtonEnabled : styles.pagerButtonDisabled,
                ]}
              >
                <Ionicons
                  name="play-skip-back"
                  size={18}
                  color={canGoPrev ? c.onSecondaryContainer : c.dim}
                />
              </Pressable>

              <Text style={styles.pagerText}>
                {parsedPos + 1}/{workoutItems.length}
              </Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next exercise"
                disabled={!canGoNext}
                onPress={() => goToIndex(parsedPos + 1)}
                style={[
                  styles.pagerButton,
                  canGoNext ? styles.pagerButtonEnabled : styles.pagerButtonDisabled,
                ]}
              >
                <Ionicons
                  name="play-skip-forward"
                  size={18}
                  color={canGoNext ? c.onSecondaryContainer : c.dim}
                />
              </Pressable>
            </View>
          ) : null}

          <View style={{ flex: 1 }}>
            <PrimaryButton label="Close" onPress={() => router.back()} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: c.scrim,
  },
  sheet: {
    flex: 1,
    backgroundColor: c.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    overflow: 'hidden',
  },
  notFoundBody: {
    padding: space.page,
  },
  scrollContent: {
    paddingHorizontal: space.page,
    paddingTop: space.xl,
    paddingBottom: space.xl,
    gap: space.l,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.m,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: c.surfaceContainer,
    borderRadius: radius.pill,
    padding: space.xs,
    gap: space.xs,
  },
  segmentTab: {
    flex: 1,
    paddingVertical: space.s,
    paddingHorizontal: space.s,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentTabActive: {
    backgroundColor: c.main,
  },
  segmentLabel: {
    ...t.labelMd,
    color: c.dim,
  },
  segmentLabelActive: {
    color: c.onMain,
    fontWeight: '600',
  },
  tabPanel: {
    gap: space.l,
  },
  metaList: {
    borderTopWidth: 1,
    borderTopColor: c.divider,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space.m,
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
    gap: space.m,
  },
  summaryRowLast: {
    borderBottomWidth: 0,
  },
  summaryValue: {
    ...t.headlineMd,
    color: c.text,
    fontVariant: ['tabular-nums'],
  },
  dimLabel: {
    ...t.bodyMd,
    color: c.dim,
  },
  dimValue: {
    ...t.titleMd,
    color: c.text,
    fontVariant: ['tabular-nums'],
  },
  infoBlock: {
    gap: space.s,
  },
  sectionLabel: {
    ...t.labelLg,
    color: c.primary,
  },
  list: {
    gap: space.m,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.m,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: c.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stepBadgeText: {
    ...t.labelSm,
    color: c.onSecondaryContainer,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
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
    paddingVertical: space.m,
  },
  workoutIconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: c.mainSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerBottom: {
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingHorizontal: space.page,
    paddingTop: space.l,
    borderTopWidth: 1,
    borderTopColor: c.divider,
    backgroundColor: c.card,
  },
  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  pagerButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pagerButtonEnabled: {
    backgroundColor: c.secondaryContainer,
  },
  pagerButtonDisabled: {
    backgroundColor: c.surfaceContainer,
    opacity: 0.45,
  },
  pagerText: {
    ...t.monoMd,
    color: c.text,
    fontVariant: ['tabular-nums'],
    paddingHorizontal: space.xs,
  },
});
