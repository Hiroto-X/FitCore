import {
  exerciseActiveSeconds,
  exerciseRestSeconds,
  exerciseSets,
} from '../exercise-utils';
import type { Exercise, Workout } from '../types';
import type {
  EngineStep,
  ExerciseSide,
  ExerciseStep,
  RestStep,
  SessionSnapshot,
  WorkoutEngineState,
  WorkoutProgress,
} from './types';

interface PlannedExerciseEntry {
  sectionIndex: number;
  sectionName: Workout['sections'][number]['name'];
  itemIndex: number;
  exercise: Exercise;
  sets: number;
  setNumber: number;
  reps: number | null;
  seconds: number | null;
  fullSetActiveSeconds: number;
  restSeconds: number;
}

export function buildWorkoutPlan(
  workout: Workout,
  exerciseMap: Readonly<Record<string, Exercise>>,
): EngineStep[] {
  const entries: PlannedExerciseEntry[] = [];

  for (let sectionIndex = 0; sectionIndex < workout.sections.length; sectionIndex++) {
    const section = workout.sections[sectionIndex];
    for (let itemIndex = 0; itemIndex < section.items.length; itemIndex++) {
      const item = section.items[itemIndex];
      const exercise = exerciseMap[item.exerciseId];
      if (!exercise) continue;

      const sets = exerciseSets(item);
      const restSeconds = exerciseRestSeconds(exercise, item);
      const fullSetActiveSeconds = exerciseActiveSeconds(exercise, item);
      const reps =
        exercise.type === 'repetition' ? (item.reps ?? exercise.defaultReps) : null;
      const seconds =
        exercise.type === 'repetition' ? null : (item.seconds ?? exercise.defaultSeconds);

      for (let setNumber = 1; setNumber <= sets; setNumber++) {
        entries.push({
          sectionIndex,
          sectionName: section.name,
          itemIndex,
          exercise,
          sets,
          setNumber,
          reps,
          seconds,
          fullSetActiveSeconds,
          restSeconds,
        });
      }
    }
  }

  const steps: EngineStep[] = [];

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const nextEntry = entries[i + 1];
    const sides: (ExerciseSide | null)[] = entry.exercise.perSide
      ? ['left', 'right']
      : [null];

    for (let sideIndex = 0; sideIndex < sides.length; sideIndex++) {
      const side = sides[sideIndex];
      const stepIndex = steps.length;
      const estimatedActiveSeconds = entry.exercise.perSide
        ? sideIndex === 0
          ? Math.floor(entry.fullSetActiveSeconds / 2)
          : entry.fullSetActiveSeconds - Math.floor(entry.fullSetActiveSeconds / 2)
        : entry.fullSetActiveSeconds;

      const exerciseStep: ExerciseStep = {
        kind: 'exercise',
        stepIndex,
        stepKey: `${entry.sectionIndex}:${entry.itemIndex}:${entry.setNumber}:${side ?? 'both'}`,
        sectionIndex: entry.sectionIndex,
        sectionName: entry.sectionName,
        itemIndex: entry.itemIndex,
        exerciseId: entry.exercise.id,
        exerciseName: entry.exercise.name,
        exerciseType: entry.exercise.type,
        setNumber: entry.setNumber,
        totalSets: entry.sets,
        perSide: entry.exercise.perSide,
        side,
        targetReps: entry.reps,
        durationSeconds: entry.seconds,
        estimatedActiveSeconds,
      };
      steps.push(exerciseStep);
    }

    if (nextEntry && entry.restSeconds > 0) {
      const restStep: RestStep = {
        kind: 'rest',
        stepIndex: steps.length,
        stepKey: `${entry.sectionIndex}:${entry.itemIndex}:${entry.setNumber}:rest`,
        sectionIndex: entry.sectionIndex,
        sectionName: entry.sectionName,
        itemIndex: entry.itemIndex,
        exerciseId: entry.exercise.id,
        exerciseName: entry.exercise.name,
        setNumber: entry.setNumber,
        totalSets: entry.sets,
        durationSeconds: entry.restSeconds,
        nextExerciseId: nextEntry.exercise.id,
        nextExerciseName: nextEntry.exercise.name,
      };
      steps.push(restStep);
    }
  }

  return steps;
}

export function createWorkoutState(
  workout: Workout,
  exerciseMap: Readonly<Record<string, Exercise>>,
): WorkoutEngineState {
  return {
    workoutId: workout.id,
    workoutName: workout.name,
    status: 'idle',
    steps: buildWorkoutPlan(workout, exerciseMap),
    currentStepIndex: 0,
    endTimeMs: null,
    remainingMs: null,
    startedAtMs: null,
    endedAtMs: null,
    pausedAtMs: null,
    totalPausedMs: 0,
    endReason: null,
    completed: [],
    skipped: [],
  };
}

export function getStepDurationMs(step: EngineStep): number | null {
  if (step.kind === 'rest') {
    return Math.max(0, Math.round(step.durationSeconds * 1000));
  }
  if (step.exerciseType === 'repetition' || step.durationSeconds === null) {
    return null;
  }
  return Math.max(0, Math.round(step.durationSeconds * 1000));
}

export function getCurrentStep(state: WorkoutEngineState): EngineStep | null {
  if (state.status === 'finished') return null;
  return state.steps[state.currentStepIndex] ?? null;
}

export function getRemainingMs(state: WorkoutEngineState, now: number): number | null {
  if (state.status === 'paused') return state.remainingMs;
  if (state.status === 'running' && state.endTimeMs !== null) {
    return Math.max(0, state.endTimeMs - now);
  }
  return null;
}

export function getElapsedActiveMs(state: WorkoutEngineState, now: number): number {
  if (state.startedAtMs === null) return 0;
  const referenceNow = state.status === 'finished' ? (state.endedAtMs ?? now) : now;
  const currentPauseMs =
    state.status === 'paused' && state.pausedAtMs !== null
      ? Math.max(0, referenceNow - state.pausedAtMs)
      : 0;
  return Math.max(0, referenceNow - state.startedAtMs - state.totalPausedMs - currentPauseMs);
}

export function getPlannedTotalSeconds(steps: readonly EngineStep[]): number {
  let total = 0;
  for (const step of steps) {
    total += step.kind === 'rest' ? step.durationSeconds : step.estimatedActiveSeconds;
  }
  return total;
}

export function getWorkoutProgress(state: WorkoutEngineState): WorkoutProgress {
  const totalExerciseSteps = state.steps.reduce(
    (sum, step) => sum + (step.kind === 'exercise' ? 1 : 0),
    0,
  );
  const currentStep = getCurrentStep(state);
  return {
    completedCount: state.completed.length,
    skippedCount: state.skipped.length,
    totalExerciseSteps,
    currentStepIndex: state.currentStepIndex,
    totalSteps: state.steps.length,
    currentSectionName: currentStep?.sectionName ?? null,
  };
}

export function buildSessionSnapshot(state: WorkoutEngineState): SessionSnapshot {
  const totalExerciseSteps = state.steps.reduce(
    (sum, step) => sum + (step.kind === 'exercise' ? 1 : 0),
    0,
  );
  return {
    workoutId: state.workoutId,
    workoutName: state.workoutName,
    startedAtMs: state.startedAtMs,
    endedAtMs: state.endedAtMs,
    totalPausedMs: state.totalPausedMs,
    endReason: state.endReason,
    totalExerciseSteps,
    completed: [...state.completed],
    skipped: [...state.skipped],
    steps: [...state.steps],
  };
}
