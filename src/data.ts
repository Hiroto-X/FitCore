import {
  getWorkoutsForExercise,
  minutesRounded,
  sectionSeconds as calcSectionSeconds,
  workoutExerciseCount,
  workoutSeconds as calcWorkoutSeconds,
} from './exercise-utils';
import { exerciseMap, exercises } from './exercises';
import type {
  CategoryId,
  CategoryMeta,
  Exercise,
  Section,
  Workout,
} from './types';

export { exercises, exerciseMap };
export type {
  CategoryId,
  CategoryMeta,
  Difficulty,
  Equipment,
  Exercise,
  ExerciseFilter,
  ExerciseType,
  RepetitionExercise,
  Section,
  SectionName,
  StretchExercise,
  TimeExercise,
  Workout,
  WorkoutExercise,
} from './types';

export const categories: CategoryMeta[] = [
  { id: 'lower', name: 'Lower body', shortName: 'Lower body', color: '#3DDCC4', icon: 'walk' },
  { id: 'chest', name: 'Chest and arms', shortName: 'Chest & arms', color: '#FF7A90', icon: 'barbell' },
  { id: 'back', name: 'Back, shoulders and forearms', shortName: 'Back & shoulders', color: '#FFC15E', icon: 'body' },
  { id: 'core', name: 'Abs and core', shortName: 'Abs & core', color: '#B48CFF', icon: 'flame' },
];

export const categoryMap: Record<CategoryId, CategoryMeta> = {
  lower: categories[0],
  chest: categories[1],
  back: categories[2],
  core: categories[3],
};

function makeSection(name: Section['name'], exerciseIds: string[]): Section {
  return { name, items: exerciseIds.map((exerciseId) => ({ exerciseId })) };
}

function makeWorkout(
  id: CategoryId,
  warm: string[],
  main: string[],
  cool: string[],
): Workout {
  const meta = categoryMap[id];
  return {
    id,
    name: meta.name,
    color: meta.color,
    icon: meta.icon,
    sections: [
      makeSection('Warm-up', warm),
      makeSection('Main workout', main),
      makeSection('Cool-down', cool),
    ],
  };
}

export const workouts: Workout[] = [
  makeWorkout(
    'lower',
    ['jumping-jacks', 'standing-knee-to-chest', 'hip-hinge', 'side-leg-circles'],
    [
      'squats',
      'lunges',
      'sumo-squat',
      'split-squat',
      'plie-squats',
      'squat-kicks',
      'wall-sit',
      'reverse-flutter-kicks',
      'fire-hydrant',
      'butt-bridge',
      'donkey-kicks',
      'frog-pump',
      'glute-kickback',
      'calf-raise-with-splayed-foot',
      'single-leg-calf-hop',
    ],
    [
      'left-quad-stretch-with-wall',
      'knee-to-chest-stretch',
      'calf-stretch',
      'glute-stretch',
      'lying-butterfly-stretch',
    ],
  ),
  makeWorkout(
    'chest',
    ['jumping-jacks', 'arm-circles-clockwise', 'arm-circles-counterclockwise', 'skipping-without-rope'],
    [
      'knee-push-ups',
      'push-ups',
      'wide-arm-push-ups',
      'staggered-push-ups',
      'hindu-push-ups',
      'decline-push-ups',
      'military-push-ups',
      'push-up-and-rotation',
      'floor-tricep-dips',
      'alternating-hooks',
      'self-resisted-biceps-curl',
      'arm-scissors',
      'burpees',
    ],
    ['shoulder-stretch', 'chest-stretch', 'cobra-stretch', 'triceps-stretch', 'standing-biceps-stretch'],
  ),
  makeWorkout(
    'back',
    ['jumping-jacks', 'arm-raises', 'wrists-and-ankles-stretch', 'cat-cow-pose'],
    [
      'incline-push-ups',
      'hover-push-up',
      'rhomboid-pulls',
      'floor-tricep-dips',
      'hip-hinge',
      'swimmer',
      'superman',
      'back-arches',
      'dumbbell-side-lateral-raise',
      'dumbbell-upright-row',
      'alternate-hammer-curl',
      'reverse-flys',
      'triceps-kickbacks',
      'dumbbell-kickbacks',
      'dumbbell-triceps-extension',
    ],
    ['side-lying-floor-stretch', 'triceps-stretch', 'childs-pose'],
  ),
  makeWorkout(
    'core',
    ['jumping-jacks', 'heel-touch'],
    [
      'abdominal-crunches',
      'crossover-crunch',
      'bicycle-crunches',
      'leg-raises',
      'v-up',
      'mountain-climber',
      'butt-bridge',
      'side-bridges',
      'plank',
      'side-plank',
      'push-up-and-rotation',
    ],
    ['cobra-stretch', 'spine-lumbar-twist-stretch'],
  ),
];

export const getExercise = (id: string): Exercise | undefined => exerciseMap[id];
export const count = (w: Workout): number => workoutExerciseCount(w);
export const sectionSeconds = (s: Section, includeLastRest = true): number =>
  calcSectionSeconds(s, exerciseMap, includeLastRest);
export const workoutTotalSeconds = (w: Workout): number => calcWorkoutSeconds(w, exerciseMap);
export const minutes = (sec: number): number => minutesRounded(sec);
export const totalMinutes = (w: Workout): number => minutesRounded(workoutTotalSeconds(w));
export const needsDumbbell = (idOrExercise: string | Exercise): boolean => {
  const exercise = typeof idOrExercise === 'string' ? exerciseMap[idOrExercise] : idOrExercise;
  return exercise?.equipment === 'dumbbells';
};
export const getWorkoutsContaining = (exerciseId: string): Workout[] =>
  getWorkoutsForExercise(exerciseId, workouts);
