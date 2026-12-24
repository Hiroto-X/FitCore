import type {
  Difficulty,
  Equipment,
  Exercise,
  ExerciseFilter,
  ExerciseType,
  Section,
  Workout,
  WorkoutExercise,
} from './types';

export function buildExerciseMap(list: readonly Exercise[]): Record<string, Exercise> {
  const map: Record<string, Exercise> = {};
  for (const exercise of list) {
    map[exercise.id] = exercise;
  }
  return map;
}

export function exerciseActiveSeconds(exercise: Exercise, item?: WorkoutExercise): number {
  const sides = exercise.perSide ? 2 : 1;
  if (exercise.type === 'repetition') {
    const reps = item?.reps ?? exercise.defaultReps;
    return Math.round(reps * exercise.secondsPerRep * sides);
  }
  const seconds = item?.seconds ?? exercise.defaultSeconds;
  return Math.round(seconds * sides);
}

export function exerciseRestSeconds(exercise: Exercise, item?: WorkoutExercise): number {
  return Math.max(0, Math.round(item?.restSeconds ?? exercise.defaultRestSeconds));
}

export function exerciseSets(item?: WorkoutExercise): number {
  const raw = item?.sets ?? 1;
  return Number.isFinite(raw) ? Math.max(1, Math.floor(raw)) : 1;
}

export function workoutExerciseSeconds(
  exercise: Exercise,
  item?: WorkoutExercise,
  includeRest = true,
): number {
  const sets = exerciseSets(item);
  const active = exerciseActiveSeconds(exercise, item) * sets;
  const restCount = includeRest ? sets : sets - 1;
  return active + exerciseRestSeconds(exercise, item) * restCount;
}

export function sectionSeconds(
  section: Section,
  exerciseMap: Readonly<Record<string, Exercise>>,
  includeLastRest = true,
): number {
  let total = 0;
  for (let i = 0; i < section.items.length; i++) {
    const item = section.items[i];
    const exercise = exerciseMap[item.exerciseId];
    if (!exercise) continue;
    const isLast = i === section.items.length - 1;
    total += workoutExerciseSeconds(exercise, item, includeLastRest || !isLast);
  }
  return total;
}

export function workoutSeconds(
  workout: Workout,
  exerciseMap: Readonly<Record<string, Exercise>>,
): number {
  let total = 0;
  for (let i = 0; i < workout.sections.length; i++) {
    const isLastSection = i === workout.sections.length - 1;
    total += sectionSeconds(workout.sections[i], exerciseMap, !isLastSection);
  }
  return total;
}

export function workoutExerciseCount(workout: Workout): number {
  return workout.sections.reduce((sum, sec) => sum + sec.items.length, 0);
}

export function minutesRounded(seconds: number): number {
  if (seconds <= 0) return 0;
  return Math.max(1, Math.round(seconds / 60));
}

export function formatSecondsShort(seconds: number): string {
  const rounded = Math.max(0, Math.round(seconds));
  if (rounded < 60) return `${rounded} sec`;
  const mins = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return rem === 0 ? `${mins} min` : `${mins}m ${rem}s`;
}

export function formatPrescription(exercise: Exercise, item?: WorkoutExercise): string {
  const sideSuffix = exercise.perSide ? ' each side' : '';
  if (exercise.type === 'repetition') {
    const reps = item?.reps ?? exercise.defaultReps;
    const unit = reps === 1 ? 'rep' : 'reps';
    return `${reps} ${unit}${sideSuffix}`;
  }
  const seconds = item?.seconds ?? exercise.defaultSeconds;
  if (exercise.type === 'stretch') {
    return `Hold ${seconds} sec${sideSuffix}`;
  }
  return `${seconds} sec${sideSuffix}`;
}

export function formatRest(seconds: number): string {
  return seconds <= 0 ? 'No rest' : `${seconds} sec rest`;
}

export function equipmentLabel(equipment: Equipment): string {
  switch (equipment) {
    case 'none':
      return 'No equipment';
    case 'wall':
      return 'Wall';
    case 'chair':
      return 'Chair or step';
    case 'dumbbells':
      return 'Dumbbells';
  }
}

export function typeLabel(type: ExerciseType): string {
  switch (type) {
    case 'repetition':
      return 'Reps';
    case 'time':
      return 'Timed';
    case 'stretch':
      return 'Stretch';
  }
}

export function difficultyLabel(difficulty: Difficulty): string {
  return difficulty === 'beginner' ? 'Beginner' : 'Intermediate';
}

export function filterExercises(
  list: readonly Exercise[],
  filter: ExerciseFilter,
): Exercise[] {
  const normalizedQuery = filter.query.trim().toLowerCase();
  return list.filter((exercise) => {
    if (filter.category !== 'all' && !exercise.categories.includes(filter.category)) {
      return false;
    }
    if (filter.type !== 'all' && exercise.type !== filter.type) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = [
      exercise.name,
      exercise.type,
      exercise.equipment,
      exercise.difficulty,
      ...exercise.muscles,
      ...exercise.instructions,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function getWorkoutsForExercise(
  exerciseId: string,
  allWorkouts: readonly Workout[],
): Workout[] {
  return allWorkouts.filter((w) =>
    w.sections.some((sec) => sec.items.some((item) => item.exerciseId === exerciseId)),
  );
}
