import { exerciseRestSeconds, exerciseSets } from '../exercise-utils';
import type { Exercise, Workout } from '../types';
import type {
  ManualAction,
  ManualExerciseEntry,
  ManualSessionState,
  ManualSessionSummary,
  ManualSetRecord,
} from './types';

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function makeSets(count: number): ManualSetRecord[] {
  return Array.from({ length: clampInt(count, 1, 20) }, () => ({
    completed: false,
    completedAtMs: null,
  }));
}

function entryTimerDurationMs(entry: ManualExerciseEntry, kind: 'exercise' | 'rest'): number {
  if (kind === 'rest') {
    return Math.max(0, Math.round(entry.restSeconds * 1000));
  }
  const sides = entry.perSide ? 2 : 1;
  const seconds = entry.targetSeconds ?? 30;
  return Math.max(0, Math.round(seconds * sides * 1000));
}

export function getVisibleManualEntries(state: ManualSessionState): ManualExerciseEntry[] {
  return state.entries.filter((e) => !e.removed);
}

export function getActiveManualEntry(state: ManualSessionState): ManualExerciseEntry | null {
  if (!state.activeEntryId) return null;
  const found = state.entries.find((e) => e.entryId === state.activeEntryId && !e.removed);
  return found ?? null;
}

export function getManualTimerRemainingMs(
  state: ManualSessionState,
  now: number,
): number | null {
  const timer = state.timer;
  if (!timer) return null;
  if (timer.status === 'done') return 0;
  if (timer.status === 'paused') return timer.remainingMs;
  if (timer.status === 'running' && timer.endTimeMs !== null) {
    return Math.max(0, timer.endTimeMs - now);
  }
  return null;
}

export function getManualProgress(state: ManualSessionState): {
  currentIndex: number;
  visibleCount: number;
  setsCompleted: number;
  totalSets: number;
} {
  const visible = getVisibleManualEntries(state);
  const currentIndex = visible.findIndex((e) => e.entryId === state.activeEntryId);
  let setsCompleted = 0;
  let totalSets = 0;
  for (const entry of visible) {
    totalSets += entry.sets.length;
    for (const set of entry.sets) {
      if (set.completed) setsCompleted++;
    }
  }
  return {
    currentIndex: currentIndex >= 0 ? currentIndex : 0,
    visibleCount: visible.length,
    setsCompleted,
    totalSets,
  };
}

export function createManualSession(
  workout: Workout,
  exerciseMap: Readonly<Record<string, Exercise>>,
  now: number,
): ManualSessionState {
  const entries: ManualExerciseEntry[] = [];
  let seq = 1;

  for (const section of workout.sections) {
    for (const item of section.items) {
      const exercise = exerciseMap[item.exerciseId];
      if (!exercise) continue;

      const sets = exerciseSets(item);
      const restSeconds = exerciseRestSeconds(exercise, item);
      const targetReps =
        exercise.type === 'repetition' ? (item.reps ?? exercise.defaultReps) : null;
      const targetSeconds =
        exercise.type === 'repetition' ? null : (item.seconds ?? exercise.defaultSeconds);

      entries.push({
        entryId: `m-${seq++}`,
        sectionName: section.name,
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        exerciseType: exercise.type,
        perSide: exercise.perSide,
        sets: makeSets(sets),
        targetReps,
        targetSeconds,
        restSeconds,
        skipped: false,
        removed: false,
        removedAtMs: null,
        addedFromLibrary: false,
      });
    }
  }

  return {
    mode: 'manual',
    workoutId: workout.id,
    workoutName: workout.name,
    status: 'running',
    entries,
    activeEntryId: entries[0]?.entryId ?? null,
    timer: null,
    startedAtMs: now,
    endedAtMs: null,
    nextEntrySeq: seq,
  };
}

export function manualReducer(
  state: ManualSessionState,
  action: ManualAction,
): ManualSessionState {
  if (state.status === 'finished') return state;

  switch (action.type) {
    case 'SELECT_ENTRY': {
      const target = state.entries.find((e) => e.entryId === action.entryId && !e.removed);
      if (!target || state.activeEntryId === action.entryId) return state;
      return { ...state, activeEntryId: action.entryId };
    }

    case 'NEXT_ENTRY': {
      const visible = getVisibleManualEntries(state);
      const idx = visible.findIndex((e) => e.entryId === state.activeEntryId);
      if (idx < 0 || idx >= visible.length - 1) return state;
      return { ...state, activeEntryId: visible[idx + 1].entryId };
    }

    case 'PREVIOUS_ENTRY': {
      const visible = getVisibleManualEntries(state);
      const idx = visible.findIndex((e) => e.entryId === state.activeEntryId);
      if (idx <= 0) return state;
      return { ...state, activeEntryId: visible[idx - 1].entryId };
    }

    case 'TOGGLE_SET': {
      let changed = false;
      const entries = state.entries.map((entry) => {
        if (entry.entryId !== action.entryId || entry.removed) return entry;
        if (action.setIndex < 0 || action.setIndex >= entry.sets.length) return entry;
        changed = true;
        const sets = entry.sets.map((s, idx) => {
          if (idx !== action.setIndex) return s;
          const nextCompleted = !s.completed;
          return {
            completed: nextCompleted,
            completedAtMs: nextCompleted ? action.now : null,
          };
        });
        const anyDone = sets.some((s) => s.completed);
        return {
          ...entry,
          sets,
          skipped: anyDone ? false : entry.skipped,
        };
      });
      return changed ? { ...state, entries } : state;
    }

    case 'UPDATE_SETS': {
      const nextCount = clampInt(action.sets, 1, 20);
      let changed = false;
      const entries = state.entries.map((entry) => {
        if (entry.entryId !== action.entryId || entry.removed) return entry;
        if (entry.sets.length === nextCount) return entry;
        changed = true;
        const sets =
          nextCount > entry.sets.length
            ? [
                ...entry.sets,
                ...makeSets(nextCount - entry.sets.length),
              ]
            : entry.sets.slice(0, nextCount);
        return { ...entry, sets };
      });
      return changed ? { ...state, entries } : state;
    }

    case 'UPDATE_TARGET': {
      let changed = false;
      const entries = state.entries.map((entry) => {
        if (entry.entryId !== action.entryId || entry.removed) return entry;
        if (entry.exerciseType === 'repetition') {
          const nextReps = clampInt(action.value, 1, 200);
          if (entry.targetReps === nextReps) return entry;
          changed = true;
          return { ...entry, targetReps: nextReps };
        }
        const nextSeconds = clampInt(action.value, 5, 600);
        if (entry.targetSeconds === nextSeconds) return entry;
        changed = true;
        return { ...entry, targetSeconds: nextSeconds };
      });
      return changed ? { ...state, entries } : state;
    }

    case 'UPDATE_REST': {
      const nextRest = clampInt(action.restSeconds, 0, 300);
      let changed = false;
      const entries = state.entries.map((entry) => {
        if (entry.entryId !== action.entryId || entry.removed) return entry;
        if (entry.restSeconds === nextRest) return entry;
        changed = true;
        return { ...entry, restSeconds: nextRest };
      });
      return changed ? { ...state, entries } : state;
    }

    case 'ADD_EXERCISE': {
      const entryId = `m-${state.nextEntrySeq}`;
      const newEntry: ManualExerciseEntry = {
        entryId,
        sectionName: action.sectionName ?? 'Main workout',
        exerciseId: action.exerciseId,
        exerciseName: action.exerciseName,
        exerciseType: action.exerciseType,
        perSide: action.perSide,
        sets: makeSets(action.sets),
        targetReps:
          action.exerciseType === 'repetition'
            ? clampInt(action.targetReps ?? 10, 1, 200)
            : null,
        targetSeconds:
          action.exerciseType === 'repetition'
            ? null
            : clampInt(action.targetSeconds ?? 30, 5, 600),
        restSeconds: clampInt(action.restSeconds, 0, 300),
        skipped: false,
        removed: false,
        removedAtMs: null,
        addedFromLibrary: true,
      };
      return {
        ...state,
        entries: [...state.entries, newEntry],
        activeEntryId: entryId,
        nextEntrySeq: state.nextEntrySeq + 1,
      };
    }

    case 'REMOVE_EXERCISE': {
      const visibleBefore = getVisibleManualEntries(state);
      const removedVisibleIdx = visibleBefore.findIndex((e) => e.entryId === action.entryId);
      if (removedVisibleIdx < 0) return state;

      const entries = state.entries.map((entry) =>
        entry.entryId === action.entryId
          ? { ...entry, removed: true, removedAtMs: action.now, skipped: false }
          : entry,
      );

      let nextActiveId = state.activeEntryId;
      if (state.activeEntryId === action.entryId) {
        const remainingVisible = entries.filter((e) => !e.removed);
        if (remainingVisible.length === 0) {
          nextActiveId = null;
        } else {
          const fallbackIdx = Math.min(removedVisibleIdx, remainingVisible.length - 1);
          nextActiveId = remainingVisible[fallbackIdx].entryId;
        }
      }

      const nextTimer = state.timer?.entryId === action.entryId ? null : state.timer;

      return {
        ...state,
        entries,
        activeEntryId: nextActiveId,
        timer: nextTimer,
      };
    }

    case 'TOGGLE_SKIP': {
      let changed = false;
      const entries = state.entries.map((entry) => {
        if (entry.entryId !== action.entryId || entry.removed) return entry;
        changed = true;
        const nextSkipped = !entry.skipped;
        return {
          ...entry,
          skipped: nextSkipped,
          sets: nextSkipped
            ? entry.sets.map((s) => ({ completed: false, completedAtMs: null }))
            : entry.sets,
        };
      });
      return changed ? { ...state, entries } : state;
    }

    case 'START_TIMER': {
      const entry = state.entries.find((e) => e.entryId === action.entryId && !e.removed);
      if (!entry) return state;
      const durationMs = entryTimerDurationMs(entry, action.kind);
      if (durationMs <= 0) return state;
      return {
        ...state,
        timer: {
          kind: action.kind,
          entryId: entry.entryId,
          status: 'running',
          durationMs,
          endTimeMs: action.now + durationMs,
          remainingMs: null,
        },
      };
    }

    case 'PAUSE_TIMER': {
      if (!state.timer || state.timer.status !== 'running' || state.timer.endTimeMs === null) {
        return state;
      }
      const remainingMs = Math.max(0, state.timer.endTimeMs - action.now);
      return {
        ...state,
        timer: {
          ...state.timer,
          status: 'paused',
          endTimeMs: null,
          remainingMs,
        },
      };
    }

    case 'RESUME_TIMER': {
      if (!state.timer || state.timer.status !== 'paused' || state.timer.remainingMs === null) {
        return state;
      }
      return {
        ...state,
        timer: {
          ...state.timer,
          status: 'running',
          endTimeMs: action.now + state.timer.remainingMs,
          remainingMs: null,
        },
      };
    }

    case 'TICK_TIMER': {
      if (!state.timer || state.timer.status !== 'running' || state.timer.endTimeMs === null) {
        return state;
      }
      if (action.now < state.timer.endTimeMs) return state;
      // Optional timer simply marks itself done; it never auto-advances exercises or ticks sets.
      return {
        ...state,
        timer: {
          ...state.timer,
          status: 'done',
          endTimeMs: null,
          remainingMs: 0,
        },
      };
    }

    case 'STOP_TIMER': {
      if (!state.timer) return state;
      return { ...state, timer: null };
    }

    case 'FINISH': {
      return {
        ...state,
        status: 'finished',
        timer: null,
        endedAtMs: action.now,
      };
    }
  }
}

export function buildManualSessionSummary(
  state: ManualSessionState,
  fallbackNowMs: number = Date.now(),
): ManualSessionSummary {
  const endedAtMs = state.endedAtMs ?? fallbackNowMs;
  const durationMs = Math.max(0, endedAtMs - state.startedAtMs);

  const completed: ManualExerciseEntry[] = [];
  const skipped: ManualExerciseEntry[] = [];
  const removed: ManualExerciseEntry[] = [];
  const incomplete: ManualExerciseEntry[] = [];

  let setsCompleted = 0;
  let totalActiveSets = 0;

  for (const entry of state.entries) {
    if (entry.removed) {
      removed.push(entry);
      continue;
    }

    const doneCount = entry.sets.filter((s) => s.completed).length;
    totalActiveSets += entry.sets.length;
    setsCompleted += doneCount;

    if (entry.skipped) {
      skipped.push(entry);
    } else if (doneCount > 0) {
      completed.push(entry);
    } else {
      incomplete.push(entry);
    }
  }

  const settingsUsed = state.entries.map((entry) => ({
    exerciseId: entry.exerciseId,
    exerciseName: entry.exerciseName,
    exerciseType: entry.exerciseType,
    perSide: entry.perSide,
    sectionName: entry.sectionName,
    sets: entry.sets.length,
    completedSets: entry.removed ? 0 : entry.sets.filter((s) => s.completed).length,
    targetReps: entry.targetReps,
    targetSeconds: entry.targetSeconds,
    restSeconds: entry.restSeconds,
    skipped: entry.skipped,
    removed: entry.removed,
    addedFromLibrary: entry.addedFromLibrary,
  }));

  return {
    mode: 'manual',
    workoutId: state.workoutId,
    workoutName: state.workoutName,
    startedAtMs: state.startedAtMs,
    endedAtMs,
    durationMs,
    setsCompleted,
    totalActiveSets,
    completed,
    skipped,
    removed,
    incomplete,
    settingsUsed,
  };
}
