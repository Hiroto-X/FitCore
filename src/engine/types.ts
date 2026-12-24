import type { CategoryId, ExerciseType, SectionName } from '../types';

export type EngineStatus = 'idle' | 'running' | 'paused' | 'finished';
export type ExerciseSide = 'left' | 'right';
export type FinishReason = 'completed' | 'early';

export interface ExerciseStep {
  kind: 'exercise';
  stepIndex: number;
  stepKey: string;
  sectionIndex: number;
  sectionName: SectionName;
  itemIndex: number;
  exerciseId: string;
  exerciseName: string;
  exerciseType: ExerciseType;
  setNumber: number;
  totalSets: number;
  perSide: boolean;
  side: ExerciseSide | null;
  /** Target reps for repetition exercises (per side when perSide is true). Null for timed/stretch. */
  targetReps: number | null;
  /** Countdown duration in seconds for time/stretch exercises (per side when perSide is true). Null for repetition. */
  durationSeconds: number | null;
  /** Estimated active seconds for this step from exercise metadata. */
  estimatedActiveSeconds: number;
}

export interface RestStep {
  kind: 'rest';
  stepIndex: number;
  stepKey: string;
  sectionIndex: number;
  sectionName: SectionName;
  itemIndex: number;
  exerciseId: string;
  exerciseName: string;
  setNumber: number;
  totalSets: number;
  durationSeconds: number;
  nextExerciseId: string;
  nextExerciseName: string;
}

export type EngineStep = ExerciseStep | RestStep;

export interface ExerciseStepRecord {
  stepKey: string;
  stepIndex: number;
  sectionName: SectionName;
  exerciseId: string;
  exerciseName: string;
  exerciseType: ExerciseType;
  setNumber: number;
  totalSets: number;
  side: ExerciseSide | null;
  targetReps: number | null;
  durationSeconds: number | null;
  recordedAtMs: number;
}

export interface WorkoutEngineState {
  workoutId: CategoryId;
  workoutName: string;
  status: EngineStatus;
  steps: EngineStep[];
  currentStepIndex: number;
  /** Unix ms end timestamp when running a timed exercise, stretch, or rest step. */
  endTimeMs: number | null;
  /** Remaining ms stored when paused on a timed exercise, stretch, or rest step. */
  remainingMs: number | null;
  startedAtMs: number | null;
  endedAtMs: number | null;
  pausedAtMs: number | null;
  totalPausedMs: number;
  endReason: FinishReason | null;
  completed: ExerciseStepRecord[];
  skipped: ExerciseStepRecord[];
}

export type WorkoutEngineAction =
  | { type: 'START'; now: number }
  | { type: 'COMPLETE_REPS'; now: number }
  | { type: 'PAUSE'; now: number }
  | { type: 'RESUME'; now: number }
  | { type: 'TICK'; now: number }
  | { type: 'SKIP'; now: number }
  | { type: 'PREVIOUS'; now: number }
  | { type: 'RESTART'; now: number }
  | { type: 'FINISH_EARLY'; now: number };

export interface WorkoutProgress {
  completedCount: number;
  skippedCount: number;
  totalExerciseSteps: number;
  currentStepIndex: number;
  totalSteps: number;
  currentSectionName: SectionName | null;
}

export interface SessionSnapshot {
  workoutId: CategoryId;
  workoutName: string;
  startedAtMs: number | null;
  endedAtMs: number | null;
  totalPausedMs: number;
  endReason: FinishReason | null;
  totalExerciseSteps: number;
  completed: ExerciseStepRecord[];
  skipped: ExerciseStepRecord[];
  steps: EngineStep[];
}
