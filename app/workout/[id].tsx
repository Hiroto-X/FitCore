import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ConfirmDialog } from '../../src/components/ConfirmDialog';
import { workoutCovers } from '../../src/covers';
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
import type { SessionMode } from '../../src/manual';
import {
  clearActiveSession,
  loadAnyActiveSession,
  type StoredActiveSession,
} from '../../src/session-storage';
import { c, radius, space, type as t } from '../../src/theme';

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { top } = useSafeAreaInsets();
  const [mode, setMode] = useState<SessionMode>('guided');
  const [existingSession, setExistingSession] = useState<StoredActiveSession | null>(null);
  const w = workouts.find((x) => x.id === id);

  if (!w) {
    return (
      <View style={[styles.notFound, { paddingTop: top + space.l }]}>
        <Empty
          title="Workout not found"
          body="Go back and pick another workout."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const cover = workoutCovers[w.id];
  const warmCount = w.sections[0]?.items.length ?? 0;
  const mainCount = w.sections[1]?.items.length ?? 0;
  const coolCount = w.sections[2]?.items.length ?? 0;

  let runningFlatIndex = 0;

  const launchMode = (targetMode: SessionMode) => {
    if (targetMode === 'manual') {
      router.push(`/workout/manual/${w.id}`);
    } else {
      router.push(`/workout/play/${w.id}`);
    }
  };

  const handleStart = async () => {
    const saved = await loadAnyActiveSession();
    if (saved) {
      setExistingSession(saved);
      return;
    }
    launchMode(mode);
  };

  const handleReplaceAndStart = async () => {
    setExistingSession(null);
    await clearActiveSession();
    launchMode(mode);
  };

  const handleResumeExisting = () => {
    if (!existingSession) return;
    const saved = existingSession;
    setExistingSession(null);
    router.push({
      pathname: saved.mode === 'manual' ? '/workout/manual/[id]' : '/workout/play/[id]',
      params: { id: saved.state.workoutId, resume: '1' },
    });
  };

  return (
    <ScrollView
      style={{ backgroundColor: c.card }}
      contentContainerStyle={{ paddingBottom: 48 }}
    >
      <View style={styles.coverContainer}>
        {cover ? (
          <Image source={cover} style={styles.coverImage} resizeMode="cover" />
        ) : (
          <View style={styles.coverFallback}>
            <Ionicons name={w.icon} size={64} color={c.primary} />
          </View>
        )}

        <View style={[styles.overlayBar, { top: top + space.m }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={({ pressed }) => [styles.overlayButton, pressed && { backgroundColor: c.surface }]}
          >
            <Ionicons name="arrow-back" size={20} color={c.text} />
          </Pressable>
        </View>
      </View>

      <View style={styles.sheetPanel}>
        <View style={styles.summary}>
          <View style={{ gap: space.xs }}>
            <Text style={s.displayMobile}>{w.name}</Text>
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Ionicons name="time-outline" size={16} color={c.dim} />
                <Text style={s.dimTabular}>
                  {totalMinutes(w)} min ({formatSecondsShort(workoutTotalSeconds(w))})
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="list-outline" size={16} color={c.dim} />
                <Text style={s.dimTabular}>{count(w)} exercises</Text>
              </View>
            </View>
          </View>

          <View style={{ gap: space.xs }}>
            <SectionBar w={w} />
            <View style={styles.phaseLabels}>
              <Text style={styles.phaseText}>Warm-up · {warmCount}</Text>
              <Text style={styles.phaseText}>Main · {mainCount}</Text>
              <Text style={styles.phaseText}>Cool-down · {coolCount}</Text>
            </View>
          </View>

          {/* Mode selector: Guided vs Manual */}
          <View style={styles.modeBox}>
            <View style={styles.segmented} accessibilityRole="tablist">
              {(['guided', 'manual'] as const).map((opt) => {
                const selected = mode === opt;
                return (
                  <Pressable
                    key={opt}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    onPress={() => setMode(opt)}
                    style={[styles.segmentTab, selected && styles.segmentTabActive]}
                  >
                    <Text style={[styles.segmentLabel, selected && styles.segmentLabelActive]}>
                      {opt === 'guided' ? 'Guided' : 'Manual'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.modeHint}>
              {mode === 'guided'
                ? 'Timers, rest periods, and transitions run automatically.'
                : 'Log sets at your own pace, edit reps/rest, or add exercises.'}
            </Text>
          </View>

          <PrimaryButton
            label={mode === 'guided' ? 'Start Guided' : 'Start Manual'}
            onPress={() => void handleStart()}
          />
        </View>

        <View style={styles.sections}>
          <View style={styles.exercisesHeader}>
            <Text style={s.h2}>Exercises</Text>
            <Text style={styles.totalText}>{count(w)} total</Text>
          </View>

          {w.sections.map((sec, sectionIndex) => {
            const isLastSection = sectionIndex === w.sections.length - 1;
            const secSeconds = sectionSeconds(sec, !isLastSection);
            return (
              <View key={sec.name} style={styles.sectionBlock}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionLabel}>{sec.name}</Text>
                  <Text style={styles.sectionMeta}>
                    {sec.items.length} · {formatSecondsShort(secSeconds)}
                  </Text>
                </View>

                <View>
                  {sec.items.map((item, itemIndex) => {
                    const exercise = getExercise(item.exerciseId);
                    if (!exercise) return null;
                    const flatIndex = runningFlatIndex++;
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
                        monoSubtitle
                        showDivider={itemIndex < sec.items.length - 1}
                        onPress={() =>
                          router.push({
                            pathname: '/exercise/[id]',
                            params: { id: exercise.id, workoutId: w.id, pos: String(flatIndex) },
                          })
                        }
                      />
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <ConfirmDialog
        visible={existingSession !== null}
        title="Replace active workout?"
        body={
          existingSession
            ? `You already have an unfinished ${existingSession.mode === 'manual' ? 'Manual' : 'Guided'} session (${existingSession.state.workoutName}). Starting a new one replaces it.`
            : ''
        }
        confirmLabel="Replace & start"
        secondaryLabel="Resume existing"
        cancelLabel="Cancel"
        onConfirm={() => void handleReplaceAndStart()}
        onSecondary={handleResumeExisting}
        onCancel={() => setExistingSession(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  notFound: {
    flex: 1,
    backgroundColor: c.bg,
    padding: space.page,
  },
  coverContainer: {
    width: '100%',
    height: 256,
    backgroundColor: c.mainSoft,
    position: 'relative',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  coverFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayBar: {
    position: 'absolute',
    left: space.page,
    right: space.page,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  overlayButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: c.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetPanel: {
    marginTop: -24,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    backgroundColor: c.card,
    paddingHorizontal: space.page,
    paddingTop: space.xl,
    gap: space.xl,
  },
  summary: {
    gap: space.m,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.l,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  phaseLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  phaseText: {
    ...t.labelSm,
    color: c.dim,
    fontVariant: ['tabular-nums'],
  },
  modeBox: {
    gap: space.xs,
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
  modeHint: {
    ...t.labelSm,
    color: c.dim,
    textAlign: 'center',
  },
  sections: {
    gap: space.l,
  },
  exercisesHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  totalText: {
    ...t.labelMd,
    color: c.dim,
    fontVariant: ['tabular-nums'],
  },
  sectionBlock: {
    gap: space.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingBottom: space.xs,
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  sectionLabel: {
    ...t.labelLg,
    color: c.primary,
  },
  sectionMeta: {
    ...t.labelSm,
    color: c.dim,
    fontVariant: ['tabular-nums'],
  },
});
