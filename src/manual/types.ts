import type { CategoryId, ExerciseType, SectionName } from '../types';

export type SessionMode = 'guided' | 'manual';

export interface ManualSetRecord {
  completed: boolean;
  completedAtMs: number | null;
}

export interface ManualTimerState {
  kind: 'exercise' | 'rest';
  entryId: string;
  status: 'running' | 'paused' | 'done';
  durationMs: number;
  /** Unix ms end timestamp while running. Null when paused or done. */
  endTimeMs: number | null;
  /** Remaining ms stored when paused. Null when running or done. */
  remainingMs: number | null;
}

export interface ManualExerciseEntry {
  entryId: string;
  sectionName: SectionName;
  exerciseId: string;
  exerciseName: string;
  exerciseType: ExerciseType;
  perSide: boolean;
  sets: ManualSetRecord[];
  /** Target reps for repetition exercises; null otherwise. */
  targetReps: number | null;
  /** Target duration in seconds for time/stretch exercises; null otherwise. */
  targetSeconds: number | null;
  restSeconds: number;
  skipped: boolean;
  removed: boolean;
  removedAtMs: number | null;
  addedFromLibrary: boolean;
}

export interface ManualSessionState {
  mode: 'manual';
  workoutId: CategoryId;
  workoutName: string;
  status: 'running' | 'finished';
  entries: ManualExerciseEntry[];
  activeEntryId: string | null;
  timer: ManualTimerState | null;
  startedAtMs: number;
  endedAtMs: number | null;
  nextEntrySeq: number;
}

export type ManualAction =
  | { type: 'SELECT_ENTRY'; entryId: string }
  | { type: 'NEXT_ENTRY' }
  | { type: 'PREVIOUS_ENTRY' }
  | { type: 'TOGGLE_SET'; entryId: string; setIndex: number; now: number }
  | { type: 'UPDATE_SETS'; entryId: string; sets: number }
  | { type: 'UPDATE_TARGET'; entryId: string; value: number }
  | { type: 'UPDATE_REST'; entryId: string; restSeconds: number }
  | {
      type: 'ADD_EXERCISE';
      exerciseId: string;
      exerciseName: string;
      exerciseType: ExerciseType;
      perSide: boolean;
      sets: number;
      targetReps: number | null;
      targetSeconds: number | null;
      restSeconds: number;
      sectionName?: SectionName;
    }
  | { type: 'REMOVE_EXERCISE'; entryId: string; now: number }
  | { type: 'TOGGLE_SKIP'; entryId: string }
  | { type: 'START_TIMER'; entryId: string; kind: 'exercise' | 'rest'; now: number }
  | { type: 'PAUSE_TIMER'; now: number }
  | { type: 'RESUME_TIMER'; now: number }
  | { type: 'TICK_TIMER'; now: number }
  | { type: 'STOP_TIMER' }
  | { type: 'FINISH'; now: number };

export interface ManualExerciseSettingRecord {
  exerciseId: string;
  exerciseName: string;
  exerciseType: ExerciseType;
  perSide: boolean;
  sectionName: SectionName;
  sets: number;
  completedSets: number;
  targetReps: number | null;
  targetSeconds: number | null;
  restSeconds: number;
  skipped: boolean;
  removed: boolean;
  addedFromLibrary: boolean;
}

export interface ManualSessionSummary {
  mode: 'manual';
  workoutId: CategoryId;
  workoutName: string;
  startedAtMs: number;
  endedAtMs: number;
  durationMs: number;
  setsCompleted: number;
  totalActiveSets: number;
  completed: ManualExerciseEntry[];
  skipped: ManualExerciseEntry[];
  removed: ManualExerciseEntry[];
  incomplete: ManualExerciseEntry[];
  settingsUsed: ManualExerciseSettingRecord[];
}
