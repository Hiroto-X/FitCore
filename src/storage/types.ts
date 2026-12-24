import type { CategoryId, ExerciseType, SectionName } from '../types';
import type { SessionMode } from '../manual';

export const STORAGE_SCHEMA_VERSION = 1;

export type SessionStatus = 'completed' | 'early';

export interface SessionExerciseSnapshot {
  exerciseId: string;
  exerciseName: string;
  exerciseType: ExerciseType;
  sectionName: SectionName;
  sets: number;
  completedSets: number;
  targetReps: number | null;
  targetSeconds: number | null;
  restSeconds: number;
  perSide: boolean;
  skipped: boolean;
  removed: boolean;
  addedFromLibrary?: boolean;
}

export interface StoredSessionRecord {
  /** Stable unique ID derived from mode + workoutId + startedAtMs for deduplication. */
  id: string;
  mode: SessionMode;
  workoutId: CategoryId;
  workoutName: string;
  status: SessionStatus;
  startedAtMs: number;
  endedAtMs: number;
  durationMs: number;
  exercisesCompleted: number;
  exercisesSkipped: number;
  exercisesRemoved: number;
  setsCompleted: number;
  totalExercises: number;
  /** Snapshot of settings used for each exercise at session time. */
  settingsSnapshot: SessionExerciseSnapshot[];
  /** Optional raw rest/timer settings active during the session. */
  restOverrideSeconds?: number | null;
}

export type AvatarId = 'barbell' | 'walk' | 'flame' | 'leaf' | 'star' | 'person';

export interface UserSettings {
  name: string;
  avatar: AvatarId;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  showDemos: boolean;
  defaultRestSeconds: number;
  defaultTimerSeconds: number;
  measurementsEnabled: boolean;
}

export interface MeasurementEntry {
  id: string;
  recordedAtMs: number;
  weightKg?: number | null;
  heightCm?: number | null;
}

export interface FitCoreStoreData {
  schemaVersion: number;
  sessions: StoredSessionRecord[];
  settings: UserSettings;
  measurements: MeasurementEntry[];
}

export type LoadStoreResult =
  | { ok: true; data: FitCoreStoreData; migrated: boolean }
  | { ok: false; error: string; rawBackup: string | null };

export interface WeeklyBarBucket {
  key: string;
  label: string;
  sessions: number;
  minutes: number;
  exercises: number;
  isToday: boolean;
}

export interface MonthlyBarBucket {
  key: string;
  label: string;
  sessions: number;
  minutes: number;
  exercises: number;
}

export interface ProgressTotals {
  workouts: number;
  minutes: number;
  exercises: number;
}
