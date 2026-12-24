import { buildExerciseMap } from '../exercise-utils';
import type { Exercise } from '../types';
import { backAndShouldersExercises } from './back';
import { chestAndArmsExercises } from './chest';
import { coreExercises } from './core';
import { lowerBodyExercises } from './lower';

export const exercises: Exercise[] = [
  ...lowerBodyExercises,
  ...chestAndArmsExercises,
  ...backAndShouldersExercises,
  ...coreExercises,
];

export const exerciseMap: Record<string, Exercise> = buildExerciseMap(exercises);
