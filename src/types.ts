import type { Slug } from 'react-native-body-highlighter';

export type MuscleSlug = Slug;
export type CategoryId = 'lower' | 'chest' | 'back' | 'core';
export type SectionName = 'Warm-up' | 'Main workout' | 'Cool-down';
export type ExerciseType = 'repetition' | 'time' | 'stretch';
export type Equipment = 'none' | 'wall' | 'chair' | 'dumbbells';
export type Difficulty = 'beginner' | 'intermediate';

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
  icon: 'walk' | 'barbell' | 'body' | 'flame';
}

export interface ExerciseBase {
  id: string;
  name: string;
  categories: CategoryId[];
  type: ExerciseType;
  equipment: Equipment;
  difficulty: Difficulty;
  muscles: string[];
  primaryMuscles: MuscleSlug[];
  secondaryMuscles: MuscleSlug[];
  /** True when the exercise prescription applies separately to left and right sides. */
  perSide: boolean;
  /** Default rest period in seconds after this exercise. */
  defaultRestSeconds: number;
  instructions: string[];
  breathing: string;
  commonMistakes: string[];
  safetyNotes: string[];
  easierModification: string;
}

export interface RepetitionExercise extends ExerciseBase {
  type: 'repetition';
  /** Default target reps (per side when perSide is true). */
  defaultReps: number;
  /** Estimated active seconds per rep (per side when perSide is true). */
  secondsPerRep: number;
}

export interface TimeExercise extends ExerciseBase {
  type: 'time';
  /** Default active duration in seconds (per side when perSide is true). */
  defaultSeconds: number;
}

export interface StretchExercise extends ExerciseBase {
  type: 'stretch';
  /** Default hold duration in seconds (per side when perSide is true). */
  defaultSeconds: number;
}

export type Exercise = RepetitionExercise | TimeExercise | StretchExercise;

export interface WorkoutExercise {
  exerciseId: string;
  /** Number of sets for this exercise slot (defaults to 1). */
  sets?: number;
  reps?: number;
  seconds?: number;
  restSeconds?: number;
}

export interface Section {
  name: SectionName;
  items: WorkoutExercise[];
}

export interface Workout {
  id: CategoryId;
  name: string;
  color: string;
  icon: 'walk' | 'barbell' | 'body' | 'flame';
  sections: Section[];
}

export interface ExerciseFilter {
  query: string;
  category: CategoryId | 'all';
  type: ExerciseType | 'all';
}
