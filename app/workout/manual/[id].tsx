import { useCallback, useEffect, useReducer, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type AppStateStatus,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ConfirmDialog } from '../../../src/components/ConfirmDialog';
import { ExerciseAnimation } from '../../../src/components/ExerciseAnimation';
import { LibraryPickerModal } from '../../../src/components/LibraryPickerModal';
import { ManualSummary } from '../../../src/components/ManualSummary';
import { playCue } from '../../../src/cues';
import { exerciseMap, getExercise, workouts, type Exercise } from '../../../src/data';
import { formatClock } from '../../../src/guided-utils';
import {
  createManualSession,
  getActiveManualEntry,
  getManualProgress,
  getManualTimerRemainingMs,
  getVisibleManualEntries,
  manualReducer,
  type ManualAction,
  type ManualSessionState,
} from '../../../src/manual';
import {
  clearActiveSession,
  DEFAULT_SETTINGS,
  loadAnyActiveSession,
  loadStore,
  recordManualSession,
  saveActiveManualSession,
} from '../../../src/storage';
import type { UserSettings } from '../../../src/storage/types';
import { c, radius, space, type as t } from '../../../src/theme';
import { Badge, Empty, PrimaryButton, s } from '../../../src/ui';

type ConfirmKind = 'leave' | 'finish' | 'remove' | null;

interface InternalState {
  ready: boolean;
  session: ManualSessionState | null;
}

type InternalMsg =
  | { type: 'HYDRATE'; session: ManualSessionState | null }
  | { type: 'MANUAL'; action: ManualAction };

function reducer(prev: InternalState, msg: InternalMsg): InternalState {
  if (msg.type === 'HYDRATE') return { ready: true, session: msg.session };
  if (!prev.session) return prev;
  const next = manualReducer(prev.session, msg.action);
  if (next === prev.session) return prev;
  return { ready: true, session: next };
}

function StepperRow({
  label,
  valueText,
  onDecrement,
  onIncrement,
}: {
  label: string;
  valueText: string;
  onDecrement: () => void;
  onIncrement: () => void;
}) {
  return (
    <View style={styles.stepperRow}>
      <Text style={s.titleMd}>{label}</Text>
      <View style={styles.stepperControls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label}`}
          onPress={onDecrement}
          style={({ pressed }) => [styles.stepperBtn, pressed && { backgroundColor: c.surfaceContainer }]}
        >
          <Ionicons name="remove" size={18} color={c.text} />
        </Pressable>
        <Text style={styles.stepperValue}>{valueText}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label}`}
          onPress={onIncrement}
          style={({ pressed }) => [styles.stepperBtn, pressed && { backgroundColor: c.surfaceContainer }]}
        >
          <Ionicons name="add" size={18} color={c.text} />
        </Pressable>
      </View>
    </View>
  );
}

export default function ManualWorkout() {
  const { id, resume } = useLocalSearchParams<{ id: string; resume?: string }>();
  const { top, bottom } = useSafeAreaInsets();
  const shouldResume = resume === '1';

  const [internal, dispatchInternal] = useReducer(reducer, { ready: false, session: null });
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [confirmKind, setConfirmKind] = useState<ConfirmKind>(null);

  useEffect(() => {
    let active = true;
    void loadStore().then((res) => {
      if (active && res.ok) setSettings(res.data.settings);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!id) {
        if (active) dispatchInternal({ type: 'HYDRATE', session: null });
        return;
      }

      if (shouldResume) {
        const saved = await loadAnyActiveSession();
        if (!active) return;
        if (saved && saved.mode === 'manual' && saved.state.workoutId === id) {
          const now = Date.now();
          setNowMs(now);
          const caughtUp =
            saved.state.timer?.status === 'running'
              ? manualReducer(saved.state, { type: 'TICK_TIMER', now })
              : saved.state;
          dispatchInternal({ type: 'HYDRATE', session: caughtUp });
          return;
        }
      }

      const workout = workouts.find((w) => w.id === id);
      if (!active) return;
      if (!workout) {
        dispatchInternal({ type: 'HYDRATE', session: null });
        return;
      }
      const now = Date.now();
      setNowMs(now);
      dispatchInternal({
        type: 'HYDRATE',
        session: createManualSession(workout, exerciseMap, now),
      });
    }
    void init();
    return () => {
      active = false;
    };
  }, [id, shouldResume]);

  const session = internal.session;

  // Persist active manual session; save finished session once to history and clear active.
  useEffect(() => {
    if (!internal.ready || !session) return;
    if (session.status === 'running') {
      void saveActiveManualSession(session);
    } else {
      void clearActiveSession();
      void recordManualSession(session);
    }
  }, [internal.ready, session]);

  // Optional timer ticker (never auto-advances exercises).
  useEffect(() => {
    if (!session?.timer || session.timer.status !== 'running' || session.timer.endTimeMs === null) {
      return;
    }
    const idInt = setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (session.timer?.endTimeMs !== null && now >= (session.timer?.endTimeMs ?? 0)) {
        void playCue('complete', settings);
      }
      dispatchInternal({ type: 'MANUAL', action: { type: 'TICK_TIMER', now } });
    }, 250);
    return () => clearInterval(idInt);
  }, [session?.timer?.status, session?.timer?.endTimeMs]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        const now = Date.now();
        setNowMs(now);
        dispatchInternal({ type: 'MANUAL', action: { type: 'TICK_TIMER', now } });
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (pickerVisible) {
        setPickerVisible(false);
        return true;
      }
      if (confirmKind !== null) {
        setConfirmKind(null);
        return true;
      }
      if (session && session.status === 'running') {
        setConfirmKind('leave');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [pickerVisible, confirmKind, session]);

  const dispatch = useCallback((action: ManualAction) => {
    dispatchInternal({ type: 'MANUAL', action });
  }, []);

  if (!internal.ready) {
    return (
      <View style={[styles.centered, { paddingTop: top }]}>
        <ActivityIndicator size="large" color={c.main} />
      </View>
    );
  }

  if (!session) {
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

  if (session.status === 'finished') {
    return <ManualSummary state={session} onDone={() => router.replace('/')} />;
  }

  const visibleEntries = getVisibleManualEntries(session);
  const activeEntry = getActiveManualEntry(session);
  const activeExercise = activeEntry ? getExercise(activeEntry.exerciseId) : undefined;
  const progress = getManualProgress(session);
  const canPrev = progress.currentIndex > 0;
  const canNext = progress.currentIndex < visibleEntries.length - 1;
  const timerRemainingMs = getManualTimerRemainingMs(session, nowMs);
  const timerForActive =
    session.timer && activeEntry && session.timer.entryId === activeEntry.entryId
      ? session.timer
      : null;

  const handleAddExercise = (exercise: Exercise) => {
    setPickerVisible(false);
    dispatch({
      type: 'ADD_EXERCISE',
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      exerciseType: exercise.type,
      perSide: exercise.perSide,
      sets: 1,
      targetReps: exercise.type === 'repetition' ? exercise.defaultReps : null,
      targetSeconds:
        exercise.type === 'repetition' ? null : settings.defaultTimerSeconds || exercise.defaultSeconds,
      restSeconds: settings.defaultRestSeconds ?? exercise.defaultRestSeconds,
    });
  };

  const handleLeaveAndSave = async () => {
    setConfirmKind(null);
    await saveActiveManualSession(session);
    router.replace('/');
  };

  const handleFinish = () => {
    setConfirmKind(null);
    dispatch({ type: 'FINISH', now: Date.now() });
  };

  const handleRemove = () => {
    setConfirmKind(null);
    if (!activeEntry) return;
    dispatch({ type: 'REMOVE_EXERCISE', entryId: activeEntry.entryId, now: Date.now() });
  };

  return (
    <View style={[styles.screen, { paddingTop: top + space.m }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Leave manual workout"
          onPress={() => setConfirmKind('leave')}
          style={({ pressed }) => [styles.iconCircleBtn, pressed && { backgroundColor: c.surface }]}
        >
          <Ionicons name="close" size={22} color={c.text} />
        </Pressable>

        <View style={styles.topCenter}>
          <Text style={styles.topSection}>Manual · {session.workoutName}</Text>
          <Text style={styles.topProgressText}>
            {progress.setsCompleted}/{progress.totalSets} sets done
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add exercise from library"
          onPress={() => setPickerVisible(true)}
          style={({ pressed }) => [styles.iconCircleBtn, pressed && { backgroundColor: c.surface }]}
        >
          <Ionicons name="add" size={22} color={c.primary} />
        </Pressable>
      </View>

      {/* Jump to any exercise in session */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.jumpStrip}
      >
        {visibleEntries.map((entry, idx) => {
          const isSelected = entry.entryId === activeEntry?.entryId;
          const allDone = entry.sets.length > 0 && entry.sets.every((x) => x.completed);
          return (
            <Pressable
              key={entry.entryId}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => dispatch({ type: 'SELECT_ENTRY', entryId: entry.entryId })}
              style={[
                styles.jumpPill,
                isSelected && styles.jumpPillActive,
                !isSelected && allDone && styles.jumpPillDone,
                !isSelected && entry.skipped && styles.jumpPillSkipped,
              ]}
            >
              <Text
                style={[
                  styles.jumpPillText,
                  isSelected && { color: c.onMain },
                  !isSelected && allDone && { color: c.onSecondaryContainer },
                ]}
              >
                {idx + 1}. {entry.exerciseName}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.content}>
        {activeEntry && activeExercise ? (
          <>
            <ExerciseAnimation
              exerciseId={activeExercise.id}
              exerciseName={activeExercise.name}
              type={activeExercise.type}
              enabled={settings.showDemos}
            />

            <View style={{ gap: space.xs }}>
              <Text style={s.displayMobile}>{activeEntry.exerciseName}</Text>
              <View style={s.badgeRow}>
                <Badge label={activeEntry.sectionName} />
                <Badge
                  label={
                    activeEntry.exerciseType === 'repetition'
                      ? 'Reps'
                      : activeEntry.exerciseType === 'stretch'
                        ? 'Stretch'
                        : 'Timed'
                  }
                  accent
                />
                {activeEntry.perSide ? <Badge label="Each side" accent /> : null}
                {activeEntry.addedFromLibrary ? <Badge label="Added" /> : null}
                {activeEntry.skipped ? <Badge label="Skipped" /> : null}
              </View>
            </View>

            {/* Sets checklist */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Sets</Text>
              {activeEntry.sets.map((set, idx) => (
                <Pressable
                  key={`${activeEntry.entryId}-set-${idx}`}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: set.completed }}
                  onPress={() =>
                    dispatch({
                      type: 'TOGGLE_SET',
                      entryId: activeEntry.entryId,
                      setIndex: idx,
                      now: Date.now(),
                    })
                  }
                  style={({ pressed }) => [
                    styles.setRow,
                    idx < activeEntry.sets.length - 1 && styles.dividerBottom,
                    pressed && { backgroundColor: c.surface },
                  ]}
                >
                  <View style={[styles.checkbox, set.completed && styles.checkboxChecked]}>
                    {set.completed ? (
                      <Ionicons name="checkmark" size={16} color={c.onMain} />
                    ) : null}
                  </View>
                  <Text style={[s.titleMd, { flex: 1 }, set.completed && { color: c.primary }]}>
                    Set {idx + 1}
                  </Text>
                  <Text style={s.dimTabular}>
                    {activeEntry.exerciseType === 'repetition'
                      ? `${activeEntry.targetReps ?? 0} reps`
                      : `${activeEntry.targetSeconds ?? 0} sec`}
                    {activeEntry.perSide ? ' / side' : ''}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Editable per-exercise settings */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Settings for this session</Text>
              <StepperRow
                label="Sets"
                valueText={String(activeEntry.sets.length)}
                onDecrement={() =>
                  dispatch({
                    type: 'UPDATE_SETS',
                    entryId: activeEntry.entryId,
                    sets: activeEntry.sets.length - 1,
                  })
                }
                onIncrement={() =>
                  dispatch({
                    type: 'UPDATE_SETS',
                    entryId: activeEntry.entryId,
                    sets: activeEntry.sets.length + 1,
                  })
                }
              />
              <View style={styles.dividerBottom} />
              {activeEntry.exerciseType === 'repetition' ? (
                <StepperRow
                  label="Reps"
                  valueText={String(activeEntry.targetReps ?? 1)}
                  onDecrement={() =>
                    dispatch({
                      type: 'UPDATE_TARGET',
                      entryId: activeEntry.entryId,
                      value: (activeEntry.targetReps ?? 1) - 1,
                    })
                  }
                  onIncrement={() =>
                    dispatch({
                      type: 'UPDATE_TARGET',
                      entryId: activeEntry.entryId,
                      value: (activeEntry.targetReps ?? 1) + 1,
                    })
                  }
                />
              ) : (
                <StepperRow
                  label="Duration"
                  valueText={`${activeEntry.targetSeconds ?? 30}s`}
                  onDecrement={() =>
                    dispatch({
                      type: 'UPDATE_TARGET',
                      entryId: activeEntry.entryId,
                      value: (activeEntry.targetSeconds ?? 30) - 5,
                    })
                  }
                  onIncrement={() =>
                    dispatch({
                      type: 'UPDATE_TARGET',
                      entryId: activeEntry.entryId,
                      value: (activeEntry.targetSeconds ?? 30) + 5,
                    })
                  }
                />
              )}
              <View style={styles.dividerBottom} />
              <StepperRow
                label="Rest"
                valueText={`${activeEntry.restSeconds}s`}
                onDecrement={() =>
                  dispatch({
                    type: 'UPDATE_REST',
                    entryId: activeEntry.entryId,
                    restSeconds: activeEntry.restSeconds - 5,
                  })
                }
                onIncrement={() =>
                  dispatch({
                    type: 'UPDATE_REST',
                    entryId: activeEntry.entryId,
                    restSeconds: activeEntry.restSeconds + 5,
                  })
                }
              />
            </View>

            {/* Optional timers — never auto-advance */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Optional timer</Text>
              {timerForActive ? (
                <View style={styles.timerActive}>
                  <Text style={s.dim}>
                    {timerForActive.kind === 'rest' ? 'Rest timer' : 'Exercise timer'}
                    {timerForActive.status === 'done' ? ' · Done' : ''}
                    {timerForActive.status === 'paused' ? ' · Paused' : ''}
                  </Text>
                  <Text style={styles.timerClock}>
                    {formatClock(timerRemainingMs ?? timerForActive.durationMs)}
                  </Text>
                  <View style={styles.timerButtonsRow}>
                    {timerForActive.status === 'running' ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => dispatch({ type: 'PAUSE_TIMER', now: Date.now() })}
                        style={styles.secondaryBtn}
                      >
                        <Text style={styles.secondaryBtnText}>Pause</Text>
                      </Pressable>
                    ) : timerForActive.status === 'paused' ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => dispatch({ type: 'RESUME_TIMER', now: Date.now() })}
                        style={styles.secondaryBtn}
                      >
                        <Text style={styles.secondaryBtnText}>Resume</Text>
                      </Pressable>
                    ) : null}
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => dispatch({ type: 'STOP_TIMER' })}
                      style={styles.outlineBtn}
                    >
                      <Text style={styles.outlineBtnText}>Clear</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={styles.timerButtonsRow}>
                  {activeEntry.exerciseType !== 'repetition' ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() =>
                        dispatch({
                          type: 'START_TIMER',
                          entryId: activeEntry.entryId,
                          kind: 'exercise',
                          now: Date.now(),
                        })
                      }
                      style={styles.secondaryBtn}
                    >
                      <Text style={styles.secondaryBtnText}>
                        Start {activeEntry.targetSeconds ?? 30}s timer
                      </Text>
                    </Pressable>
                  ) : null}
                  {activeEntry.restSeconds > 0 ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() =>
                        dispatch({
                          type: 'START_TIMER',
                          entryId: activeEntry.entryId,
                          kind: 'rest',
                          now: Date.now(),
                        })
                      }
                      style={styles.secondaryBtn}
                    >
                      <Text style={styles.secondaryBtnText}>
                        Start {activeEntry.restSeconds}s rest
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              )}
              <Text style={styles.helperNote}>Timers never auto-advance or tick sets off.</Text>
            </View>

            {/* Skip / Remove actions */}
            <View style={styles.utilityRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  dispatch({ type: 'TOGGLE_SKIP', entryId: activeEntry.entryId })
                }
                style={styles.utilityBtn}
              >
                <Ionicons name="play-skip-forward-outline" size={16} color={c.dim} />
                <Text style={styles.utilityText}>
                  {activeEntry.skipped ? 'Unskip' : 'Skip exercise'}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmKind('remove')}
                style={styles.utilityBtn}
              >
                <Ionicons name="trash-outline" size={16} color={c.dim} />
                <Text style={styles.utilityText}>Remove from session</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <Empty
            title="No exercises left in this session"
            body="Add an exercise from the library or finish this session."
            actionLabel="Add exercise"
            onAction={() => setPickerVisible(true)}
          />
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(space.l, bottom + space.m) }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous exercise"
          disabled={!canPrev}
          onPress={() => dispatch({ type: 'PREVIOUS_ENTRY' })}
          style={[styles.pagerBtn, canPrev ? styles.pagerBtnEnabled : styles.pagerBtnDisabled]}
        >
          <Ionicons
            name="play-skip-back"
            size={20}
            color={canPrev ? c.onSecondaryContainer : c.dim}
          />
        </Pressable>

        <View style={{ flex: 1 }}>
          <PrimaryButton label="Finish" onPress={() => setConfirmKind('finish')} />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next exercise"
          disabled={!canNext}
          onPress={() => dispatch({ type: 'NEXT_ENTRY' })}
          style={[styles.pagerBtn, canNext ? styles.pagerBtnEnabled : styles.pagerBtnDisabled]}
        >
          <Ionicons
            name="play-skip-forward"
            size={20}
            color={canNext ? c.onSecondaryContainer : c.dim}
          />
        </Pressable>
      </View>

      <LibraryPickerModal
        visible={pickerVisible}
        onSelect={handleAddExercise}
        onClose={() => setPickerVisible(false)}
      />

      <ConfirmDialog
        visible={confirmKind === 'leave'}
        title="Leave manual workout?"
        body="Your progress is saved so you can resume from Home later."
        confirmLabel="Leave & save"
        secondaryLabel="Finish now"
        onConfirm={() => void handleLeaveAndSave()}
        onSecondary={handleFinish}
        onCancel={() => setConfirmKind(null)}
      />

      <ConfirmDialog
        visible={confirmKind === 'finish'}
        title="Finish this session?"
        body="We'll show a summary with your duration, sets done, and exercises completed, skipped, or removed."
        confirmLabel="Finish"
        onConfirm={handleFinish}
        onCancel={() => setConfirmKind(null)}
      />

      <ConfirmDialog
        visible={confirmKind === 'remove'}
        title="Remove from this session?"
        body="This only removes the exercise from today's manual session. The workout itself stays unchanged."
        confirmLabel="Remove"
        cancelLabel="Cancel"
        onConfirm={handleRemove}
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
    paddingBottom: space.s,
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
  jumpStrip: {
    paddingHorizontal: space.page,
    paddingVertical: space.s,
    gap: space.s,
  },
  jumpPill: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.card,
    paddingHorizontal: space.m,
    paddingVertical: 7,
  },
  jumpPillActive: {
    backgroundColor: c.main,
    borderColor: c.main,
  },
  jumpPillDone: {
    backgroundColor: c.secondaryContainer,
    borderColor: c.secondaryContainer,
  },
  jumpPillSkipped: {
    opacity: 0.65,
  },
  jumpPillText: {
    ...t.labelSm,
    color: c.dim,
    fontWeight: '600',
  },
  content: {
    paddingHorizontal: space.page,
    paddingTop: space.s,
    paddingBottom: space.xl,
    gap: space.l,
  },
  card: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.l,
    gap: space.s,
  },
  cardTitle: {
    ...t.labelLg,
    color: c.primary,
    marginBottom: 2,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingVertical: space.m,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: c.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.card,
  },
  checkboxChecked: {
    backgroundColor: c.main,
    borderColor: c.main,
  },
  dividerBottom: {
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space.s,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
  },
  stepperBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    ...t.titleMd,
    color: c.text,
    minWidth: 40,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  timerActive: {
    alignItems: 'center',
    gap: space.s,
    paddingVertical: space.xs,
  },
  timerClock: {
    fontSize: 40,
    lineHeight: 46,
    fontWeight: '800',
    color: c.text,
    fontVariant: ['tabular-nums'],
  },
  timerButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.s,
    paddingTop: space.xs,
  },
  secondaryBtn: {
    flexGrow: 1,
    minHeight: 44,
    borderRadius: radius.pill,
    backgroundColor: c.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.l,
  },
  secondaryBtnText: {
    ...t.labelMd,
    color: c.onSecondaryContainer,
    fontWeight: '600',
  },
  outlineBtn: {
    minHeight: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.line,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.l,
  },
  outlineBtnText: {
    ...t.labelMd,
    color: c.dim,
    fontWeight: '600',
  },
  helperNote: {
    ...t.labelSm,
    color: c.dim,
  },
  utilityRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: space.m,
  },
  utilityBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingVertical: space.s,
    paddingHorizontal: space.m,
  },
  utilityText: {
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
});
