import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ConfirmDialog } from '../../../src/components/ConfirmDialog';
import { ExerciseAnimation } from '../../../src/components/ExerciseAnimation';
import { WorkoutSummary } from '../../../src/components/WorkoutSummary';
import { getExercise } from '../../../src/data';
import { getStepDurationMs } from '../../../src/engine';
import {
  formatClock,
  getCompletedExercisePosition,
  getNextExerciseStep,
} from '../../../src/guided-utils';
import { useWorkoutPlayer } from '../../../src/hooks/useWorkoutPlayer';
import { c, radius, space, type as t } from '../../../src/theme';
import { Badge, Empty, ExerciseThumbnail, PrimaryButton, s } from '../../../src/ui';

type ConfirmKind = 'leave' | 'finish' | 'restart' | null;

export default function PlayWorkout() {
  const { id, resume } = useLocalSearchParams<{ id: string; resume?: string }>();
  const { top, bottom } = useSafeAreaInsets();
  const shouldResume = resume === '1';

  const { ready, state, currentStep, remainingMs, settings, dispatch, saveNow } =
    useWorkoutPlayer(id, shouldResume);

  const [confirmKind, setConfirmKind] = useState<ConfirmKind>(null);

  const requestLeave = useCallback(() => {
    if (!state || state.status === 'finished') {
      router.back();
      return;
    }
    setConfirmKind('leave');
  }, [state]);

  // Intercept Android hardware back button while a workout is active or paused.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (confirmKind !== null) {
        setConfirmKind(null);
        return true;
      }
      if (state && state.status !== 'finished') {
        setConfirmKind('leave');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [confirmKind, state]);

  if (!ready) {
    return (
      <View style={[styles.centered, { paddingTop: top }]}>
        <ActivityIndicator size="large" color={c.main} />
      </View>
    );
  }

  if (!state) {
    return (
      <View style={[styles.notFound, { paddingTop: top + space.xl }]}>
        <Empty
          title="Workout not found"
          body="Go back and pick another workout."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  if (state.status === 'finished') {
    return (
      <WorkoutSummary
        state={state}
        onDone={() => router.replace('/')}
        onRestart={() => dispatch('RESTART')}
      />
    );
  }

  const isPaused = state.status === 'paused';
  const pos = getCompletedExercisePosition(state);
  const progressFraction = pos.total > 0 ? pos.current / pos.total : 0;
  const nextExerciseStep = getNextExerciseStep(state);
  const nextExercise = nextExerciseStep ? getExercise(nextExerciseStep.exerciseId) : undefined;
  const canGoPrev = state.currentStepIndex > 0;

  const handleLeaveAndSave = async () => {
    setConfirmKind(null);
    await saveNow();
    router.replace('/');
  };

  const handleFinishEarly = () => {
    setConfirmKind(null);
    dispatch('FINISH_EARLY');
  };

  const handleRestart = () => {
    setConfirmKind(null);
    dispatch('RESTART');
  };

  // REST SCREEN
  if (currentStep?.kind === 'rest') {
    const totalRestMs = getStepDurationMs(currentStep) ?? 0;
    const restFraction =
      totalRestMs > 0 && remainingMs !== null
        ? Math.max(0, Math.min(1, 1 - remainingMs / totalRestMs))
        : 0;

    return (
      <View style={[styles.screen, { paddingTop: top + space.m }]}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Leave workout"
            onPress={requestLeave}
            style={({ pressed }) => [styles.iconCircleBtn, pressed && { backgroundColor: c.surface }]}
          >
            <Ionicons name="close" size={22} color={c.text} />
          </Pressable>

          <View style={styles.topCenter}>
            <Text style={styles.topSection}>{currentStep.sectionName}</Text>
            <Text style={styles.topProgressText}>
              Rest · Next {pos.current + 1}/{pos.total}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isPaused ? 'Resume rest timer' : 'Pause rest timer'}
            onPress={() => dispatch(isPaused ? 'RESUME' : 'PAUSE')}
            style={({ pressed }) => [styles.iconCircleBtn, pressed && { backgroundColor: c.surface }]}
          >
            <Ionicons name={isPaused ? 'play' : 'pause'} size={20} color={c.primary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.restContent}>
          <View style={styles.restHero}>
            <Text style={styles.restLabel}>{isPaused ? 'Rest paused' : 'Rest'}</Text>
            <Text style={styles.restClock}>{formatClock(remainingMs ?? totalRestMs)}</Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${restFraction * 100}%` }]} />
            </View>
          </View>

          {nextExercise && nextExerciseStep ? (
            <View style={styles.nextCard}>
              <View style={styles.nextHeader}>
                <Text style={styles.nextTag}>Up next</Text>
                <Text style={s.dimTabular}>
                  {nextExerciseStep.exerciseType === 'repetition'
                    ? `${nextExerciseStep.targetReps} reps`
                    : `${nextExerciseStep.durationSeconds} sec`}
                  {nextExerciseStep.side
                    ? ` · ${nextExerciseStep.side === 'left' ? 'Left' : 'Right'} side`
                    : ''}
                </Text>
              </View>
              <Text style={s.h2}>{nextExercise.name}</Text>
              <ExerciseAnimation
                exerciseId={nextExercise.id}
                exerciseName={nextExercise.name}
                type={nextExercise.type}
                enabled={settings.showDemos}
              />
            </View>
          ) : null}

          <View style={styles.secondaryActionsRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setConfirmKind('restart')}
              style={styles.textAction}
            >
              <Ionicons name="refresh" size={16} color={c.dim} />
              <Text style={styles.textActionLabel}>Restart</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setConfirmKind('finish')}
              style={styles.textAction}
            >
              <Ionicons name="flag-outline" size={16} color={c.dim} />
              <Text style={styles.textActionLabel}>Finish early</Text>
            </Pressable>
          </View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(space.l, bottom + space.m) }]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => dispatch('SKIP')}
            style={({ pressed }) => [
              styles.secondaryFooterBtn,
              pressed && { backgroundColor: c.surfaceContainer },
            ]}
          >
            <Text style={styles.secondaryFooterText}>Skip rest</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              label={isPaused ? 'Resume' : 'Continue'}
              onPress={() => dispatch(isPaused ? 'RESUME' : 'SKIP')}
            />
          </View>
        </View>

        <ConfirmDialog
          visible={confirmKind === 'leave'}
          title="Leave workout?"
          body="Your progress is saved so you can resume from Home later."
          confirmLabel="Leave & save"
          secondaryLabel="Finish early"
          onConfirm={() => void handleLeaveAndSave()}
          onSecondary={handleFinishEarly}
          onCancel={() => setConfirmKind(null)}
        />
        <ConfirmDialog
          visible={confirmKind === 'finish'}
          title="Finish workout early?"
          body="Only completed and skipped exercises so far will be shown on your summary."
          confirmLabel="Finish early"
          onConfirm={handleFinishEarly}
          onCancel={() => setConfirmKind(null)}
        />
        <ConfirmDialog
          visible={confirmKind === 'restart'}
          title="Restart workout?"
          body="This resets all progress, timers, and completed exercises for this session."
          confirmLabel="Restart"
          onConfirm={handleRestart}
          onCancel={() => setConfirmKind(null)}
        />
      </View>
    );
  }

  // ACTIVE EXERCISE SCREEN
  const exercise = currentStep ? getExercise(currentStep.exerciseId) : undefined;
  const isTimed = currentStep?.exerciseType !== 'repetition';
  const totalStepMs = currentStep ? (getStepDurationMs(currentStep) ?? 0) : 0;
  const timerFraction =
    totalStepMs > 0 && remainingMs !== null
      ? Math.max(0, Math.min(1, 1 - remainingMs / totalStepMs))
      : 0;

  return (
    <View style={[styles.screen, { paddingTop: top + space.m }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Leave workout"
          onPress={requestLeave}
          style={({ pressed }) => [styles.iconCircleBtn, pressed && { backgroundColor: c.surface }]}
        >
          <Ionicons name="close" size={22} color={c.text} />
        </Pressable>

        <View style={styles.topCenter}>
          <Text style={styles.topSection}>{currentStep?.sectionName ?? state.workoutName}</Text>
          <Text style={styles.topProgressText}>
            Exercise {pos.current}/{pos.total}
            {isPaused ? ' · Paused' : ''}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isPaused ? 'Resume workout' : 'Pause workout'}
          onPress={() => dispatch(isPaused ? 'RESUME' : 'PAUSE')}
          style={({ pressed }) => [styles.iconCircleBtn, pressed && { backgroundColor: c.surface }]}
        >
          <Ionicons name={isPaused ? 'play' : 'pause'} size={20} color={c.primary} />
        </Pressable>
      </View>

      <View style={styles.topProgressTrack}>
        <View style={[styles.topProgressFill, { width: `${progressFraction * 100}%` }]} />
      </View>

      <ScrollView contentContainerStyle={styles.activeContent}>
        {exercise && currentStep ? (
          <>
            <ExerciseAnimation
              exerciseId={exercise.id}
              exerciseName={exercise.name}
              type={exercise.type}
              enabled={settings.showDemos}
            />

            <View style={styles.titleBlock}>
              <Text style={s.displayMobile}>{exercise.name}</Text>
              <View style={s.badgeRow}>
                {currentStep.side ? (
                  <Badge
                    label={currentStep.side === 'left' ? 'Left side' : 'Right side'}
                    accent
                  />
                ) : null}
                {currentStep.totalSets > 1 ? (
                  <Badge label={`Set ${currentStep.setNumber}/${currentStep.totalSets}`} accent />
                ) : null}
                <Badge
                  label={
                    currentStep.exerciseType === 'stretch'
                      ? 'Stretch'
                      : currentStep.exerciseType === 'time'
                        ? 'Timed'
                        : 'Reps'
                  }
                />
              </View>
            </View>

            <View style={styles.targetCard}>
              {isTimed ? (
                <>
                  <Text style={styles.clockValue}>
                    {formatClock(remainingMs ?? totalStepMs)}
                  </Text>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${timerFraction * 100}%` }]} />
                  </View>
                  <Text style={s.dim}>
                    {isPaused
                      ? 'Paused — resume when ready'
                      : currentStep.exerciseType === 'stretch'
                        ? 'Hold steadily until the timer ends'
                        : 'Keep moving until the timer ends'}
                  </Text>
                </>
              ) : (
                <>
                  <Text style={styles.clockValue}>{currentStep.targetReps} reps</Text>
                  <Text style={s.dim}>
                    {isPaused
                      ? 'Paused — tap Resume or Done when ready'
                      : 'Tap Done when you finish this set'}
                  </Text>
                </>
              )}
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoHeading}>Instructions</Text>
              {exercise.instructions.map((step, index) => (
                <View key={step} style={styles.stepRow}>
                  <View style={styles.stepBadge}>
                    <Text style={styles.stepBadgeText}>{index + 1}</Text>
                  </View>
                  <Text style={[s.body, { flex: 1 }]}>{step}</Text>
                </View>
              ))}
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoHeading}>Breathing</Text>
              <Text style={s.body}>{exercise.breathing}</Text>
            </View>

            {nextExercise && nextExerciseStep ? (
              <View style={styles.previewRow}>
                <ExerciseThumbnail exercise={nextExercise} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.nextTag}>Next exercise</Text>
                  <Text style={s.titleMd}>{nextExercise.name}</Text>
                  <Text style={s.dimTabular}>
                    {nextExerciseStep.exerciseType === 'repetition'
                      ? `${nextExerciseStep.targetReps} reps`
                      : `${nextExerciseStep.durationSeconds} sec`}
                    {nextExerciseStep.side
                      ? ` · ${nextExerciseStep.side === 'left' ? 'Left' : 'Right'}`
                      : ''}
                  </Text>
                </View>
              </View>
            ) : null}

            <View style={styles.secondaryActionsRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmKind('restart')}
                style={styles.textAction}
              >
                <Ionicons name="refresh" size={16} color={c.dim} />
                <Text style={styles.textActionLabel}>Restart</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmKind('finish')}
                style={styles.textAction}
              >
                <Ionicons name="flag-outline" size={16} color={c.dim} />
                <Text style={styles.textActionLabel}>Finish early</Text>
              </Pressable>
            </View>
          </>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(space.l, bottom + space.m) }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous step"
          disabled={!canGoPrev}
          onPress={() => dispatch('PREVIOUS')}
          style={[
            styles.pagerBtn,
            canGoPrev ? styles.pagerBtnEnabled : styles.pagerBtnDisabled,
          ]}
        >
          <Ionicons
            name="play-skip-back"
            size={20}
            color={canGoPrev ? c.onSecondaryContainer : c.dim}
          />
        </Pressable>

        <View style={{ flex: 1 }}>
          {isTimed ? (
            <PrimaryButton
              label={isPaused ? 'Resume' : 'Pause'}
              onPress={() => dispatch(isPaused ? 'RESUME' : 'PAUSE')}
            />
          ) : (
            <PrimaryButton
              label={isPaused ? 'Resume' : 'Done'}
              onPress={() => dispatch(isPaused ? 'RESUME' : 'COMPLETE_REPS')}
            />
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip exercise"
          onPress={() => dispatch('SKIP')}
          style={[styles.pagerBtn, styles.pagerBtnEnabled]}
        >
          <Ionicons name="play-skip-forward" size={20} color={c.onSecondaryContainer} />
        </Pressable>
      </View>

      <ConfirmDialog
        visible={confirmKind === 'leave'}
        title="Leave workout?"
        body="Your progress is saved so you can resume from Home later."
        confirmLabel="Leave & save"
        secondaryLabel="Finish early"
        onConfirm={() => void handleLeaveAndSave()}
        onSecondary={handleFinishEarly}
        onCancel={() => setConfirmKind(null)}
      />
      <ConfirmDialog
        visible={confirmKind === 'finish'}
        title="Finish workout early?"
        body="Only completed and skipped exercises so far will be shown on your summary."
        confirmLabel="Finish early"
        onConfirm={handleFinishEarly}
        onCancel={() => setConfirmKind(null)}
      />
      <ConfirmDialog
        visible={confirmKind === 'restart'}
        title="Restart workout?"
        body="This resets all progress, timers, and completed exercises for this session."
        confirmLabel="Restart"
        onConfirm={handleRestart}
        onCancel={() => setConfirmKind(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    backgroundColor: c.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFound: {
    flex: 1,
    backgroundColor: c.bg,
    padding: space.page,
  },
  screen: {
    flex: 1,
    backgroundColor: c.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.page,
    paddingBottom: space.m,
    gap: space.m,
  },
  topCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  topSection: {
    ...t.labelMd,
    color: c.primary,
    fontWeight: '600',
  },
  topProgressText: {
    ...t.labelSm,
    color: c.dim,
    fontVariant: ['tabular-nums'],
  },
  iconCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topProgressTrack: {
    height: 4,
    backgroundColor: c.surfaceContainer,
    marginHorizontal: space.page,
    borderRadius: radius.pill,
    overflow: 'hidden',
    marginBottom: space.m,
  },
  topProgressFill: {
    height: '100%',
    backgroundColor: c.main,
    borderRadius: radius.pill,
  },
  activeContent: {
    paddingHorizontal: space.page,
    paddingBottom: space.xl,
    gap: space.l,
  },
  restContent: {
    paddingHorizontal: space.page,
    paddingTop: space.m,
    paddingBottom: space.xl,
    gap: space.xl,
  },
  restHero: {
    alignItems: 'center',
    gap: space.m,
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.xl,
  },
  restLabel: {
    ...t.labelLg,
    color: c.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  restClock: {
    fontSize: 56,
    lineHeight: 62,
    fontWeight: '800',
    color: c.text,
    fontVariant: ['tabular-nums'],
  },
  nextCard: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.l,
    gap: space.m,
  },
  nextHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nextTag: {
    ...t.labelSm,
    color: c.primary,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  titleBlock: {
    gap: space.s,
  },
  targetCard: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.l,
    alignItems: 'center',
    gap: space.s,
  },
  clockValue: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: '800',
    color: c.text,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    width: '100%',
    height: 6,
    backgroundColor: c.surfaceContainer,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: c.main,
    borderRadius: radius.pill,
  },
  infoCard: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.l,
    gap: space.m,
  },
  infoHeading: {
    ...t.labelLg,
    color: c.primary,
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
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.m,
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xl,
    paddingTop: space.xs,
  },
  textAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingVertical: space.s,
    paddingHorizontal: space.m,
  },
  textActionLabel: {
    ...t.labelMd,
    color: c.dim,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingHorizontal: space.page,
    paddingTop: space.m,
    borderTopWidth: 1,
    borderTopColor: c.divider,
    backgroundColor: c.card,
  },
  pagerBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pagerBtnEnabled: {
    backgroundColor: c.secondaryContainer,
  },
  pagerBtnDisabled: {
    backgroundColor: c.surfaceContainer,
    opacity: 0.45,
  },
  secondaryFooterBtn: {
    minHeight: 52,
    borderRadius: radius.pill,
    backgroundColor: c.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.l,
  },
  secondaryFooterText: {
    ...t.labelLg,
    color: c.onSecondaryContainer,
  },
});
