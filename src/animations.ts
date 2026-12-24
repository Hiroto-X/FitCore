import type { ImageSourcePropType } from 'react-native';

export type ExerciseDemoAsset =
  | {
      kind: 'poses';
      start: ImageSourcePropType;
      peak: ImageSourcePropType;
      source: 'repdb';
    }
  | {
      kind: 'still';
      main: ImageSourcePropType;
      source: 'repdb';
    };

/**
 * Bundled RepDB free-tier flat illustrations (512x512 WebP) strictly matched
 * to exercises that represent the exact same movement.
 * Unmatched exercises are intentionally omitted so ExerciseAnimation shows
 * its labelled "No demo yet" placeholder.
 *
 * Attribution: Exercise data by RepDB (https://repdb.co)
 */
export const exerciseAnimations: Partial<Record<string, ExerciseDemoAsset>> = {
  // Lower body
  'jumping-jacks': {
    kind: 'poses',
    start: require('../assets/repdb/jumping-jacks-start.webp'),
    peak: require('../assets/repdb/jumping-jacks-peak.webp'),
    source: 'repdb',
  },
  squats: {
    kind: 'poses',
    start: require('../assets/repdb/bodyweight-squat-start.webp'),
    peak: require('../assets/repdb/bodyweight-squat-peak.webp'),
    source: 'repdb',
  },
  lunges: {
    kind: 'poses',
    start: require('../assets/repdb/lunge-start.webp'),
    peak: require('../assets/repdb/lunge-peak.webp'),
    source: 'repdb',
  },
  'split-squat': {
    kind: 'poses',
    start: require('../assets/repdb/split-squat-start.webp'),
    peak: require('../assets/repdb/split-squat-peak.webp'),
    source: 'repdb',
  },
  'wall-sit': {
    kind: 'still',
    main: require('../assets/repdb/wall-sit-main.webp'),
    source: 'repdb',
  },
  'fire-hydrant': {
    kind: 'poses',
    start: require('../assets/repdb/fire-hydrant-start.webp'),
    peak: require('../assets/repdb/fire-hydrant-peak.webp'),
    source: 'repdb',
  },
  'butt-bridge': {
    kind: 'poses',
    start: require('../assets/repdb/glute-bridge-start.webp'),
    peak: require('../assets/repdb/glute-bridge-peak.webp'),
    source: 'repdb',
  },
  'glute-kickback': {
    kind: 'poses',
    start: require('../assets/repdb/glute-kickback-start.webp'),
    peak: require('../assets/repdb/glute-kickback-peak.webp'),
    source: 'repdb',
  },
  'left-quad-stretch-with-wall': {
    kind: 'still',
    main: require('../assets/repdb/standing-quad-stretch-main.webp'),
    source: 'repdb',
  },
  'knee-to-chest-stretch': {
    kind: 'still',
    main: require('../assets/repdb/knee-to-chest-stretch-main.webp'),
    source: 'repdb',
  },
  'calf-stretch': {
    kind: 'still',
    main: require('../assets/repdb/standing-calf-stretch-main.webp'),
    source: 'repdb',
  },

  // Chest and arms
  'knee-push-ups': {
    kind: 'poses',
    start: require('../assets/repdb/knee-push-ups-start.webp'),
    peak: require('../assets/repdb/knee-push-ups-peak.webp'),
    source: 'repdb',
  },
  'push-ups': {
    kind: 'poses',
    start: require('../assets/repdb/push-up-start.webp'),
    peak: require('../assets/repdb/push-up-peak.webp'),
    source: 'repdb',
  },
  'wide-arm-push-ups': {
    kind: 'poses',
    start: require('../assets/repdb/wide-grip-push-ups-start.webp'),
    peak: require('../assets/repdb/wide-grip-push-ups-peak.webp'),
    source: 'repdb',
  },
  'decline-push-ups': {
    kind: 'poses',
    start: require('../assets/repdb/decline-push-up-start.webp'),
    peak: require('../assets/repdb/decline-push-up-peak.webp'),
    source: 'repdb',
  },
  'floor-tricep-dips': {
    kind: 'poses',
    start: require('../assets/repdb/crab-dips-start.webp'),
    peak: require('../assets/repdb/crab-dips-peak.webp'),
    source: 'repdb',
  },
  burpees: {
    kind: 'still',
    main: require('../assets/repdb/burpees-main.webp'),
    source: 'repdb',
  },
  'shoulder-stretch': {
    kind: 'still',
    main: require('../assets/repdb/cross-body-shoulder-stretch-main.webp'),
    source: 'repdb',
  },
  'cobra-stretch': {
    kind: 'still',
    main: require('../assets/repdb/cobra-stretch-main.webp'),
    source: 'repdb',
  },
  'triceps-stretch': {
    kind: 'still',
    main: require('../assets/repdb/overhead-triceps-stretch-main.webp'),
    source: 'repdb',
  },

  // Back, shoulders and forearms
  'cat-cow-pose': {
    kind: 'still',
    main: require('../assets/repdb/cat-cow-main.webp'),
    source: 'repdb',
  },
  'incline-push-ups': {
    kind: 'poses',
    start: require('../assets/repdb/incline-push-ups-start.webp'),
    peak: require('../assets/repdb/incline-push-ups-peak.webp'),
    source: 'repdb',
  },
  superman: {
    kind: 'poses',
    start: require('../assets/repdb/superman-start.webp'),
    peak: require('../assets/repdb/superman-peak.webp'),
    source: 'repdb',
  },
  'dumbbell-side-lateral-raise': {
    kind: 'poses',
    start: require('../assets/repdb/lateral-raise-start.webp'),
    peak: require('../assets/repdb/lateral-raise-peak.webp'),
    source: 'repdb',
  },
  'dumbbell-upright-row': {
    kind: 'poses',
    start: require('../assets/repdb/dumbbell-upright-row-start.webp'),
    peak: require('../assets/repdb/dumbbell-upright-row-peak.webp'),
    source: 'repdb',
  },
  'alternate-hammer-curl': {
    kind: 'poses',
    start: require('../assets/repdb/hammer-curl-start.webp'),
    peak: require('../assets/repdb/hammer-curl-peak.webp'),
    source: 'repdb',
  },
  'reverse-flys': {
    kind: 'poses',
    start: require('../assets/repdb/dumbbell-reverse-fly-start.webp'),
    peak: require('../assets/repdb/dumbbell-reverse-fly-peak.webp'),
    source: 'repdb',
  },
  'triceps-kickbacks': {
    kind: 'poses',
    start: require('../assets/repdb/tricep-kickback-start.webp'),
    peak: require('../assets/repdb/tricep-kickback-peak.webp'),
    source: 'repdb',
  },
  'dumbbell-triceps-extension': {
    kind: 'poses',
    start: require('../assets/repdb/dumbbell-tricep-extension-start.webp'),
    peak: require('../assets/repdb/dumbbell-tricep-extension-peak.webp'),
    source: 'repdb',
  },
  'childs-pose': {
    kind: 'still',
    main: require('../assets/repdb/childs-pose-main.webp'),
    source: 'repdb',
  },

  // Abs and core
  'heel-touch': {
    kind: 'poses',
    start: require('../assets/repdb/heel-touches-start.webp'),
    peak: require('../assets/repdb/heel-touches-peak.webp'),
    source: 'repdb',
  },
  'abdominal-crunches': {
    kind: 'poses',
    start: require('../assets/repdb/crunches-start.webp'),
    peak: require('../assets/repdb/crunches-peak.webp'),
    source: 'repdb',
  },
  'crossover-crunch': {
    kind: 'poses',
    start: require('../assets/repdb/cross-body-crunch-start.webp'),
    peak: require('../assets/repdb/cross-body-crunch-peak.webp'),
    source: 'repdb',
  },
  'bicycle-crunches': {
    kind: 'poses',
    start: require('../assets/repdb/bicycle-crunch-start.webp'),
    peak: require('../assets/repdb/bicycle-crunch-peak.webp'),
    source: 'repdb',
  },
  'leg-raises': {
    kind: 'poses',
    start: require('../assets/repdb/lying-leg-raise-start.webp'),
    peak: require('../assets/repdb/lying-leg-raise-peak.webp'),
    source: 'repdb',
  },
  'v-up': {
    kind: 'poses',
    start: require('../assets/repdb/v-ups-start.webp'),
    peak: require('../assets/repdb/v-ups-peak.webp'),
    source: 'repdb',
  },
  'mountain-climber': {
    kind: 'poses',
    start: require('../assets/repdb/mountain-climbers-start.webp'),
    peak: require('../assets/repdb/mountain-climbers-peak.webp'),
    source: 'repdb',
  },
  plank: {
    kind: 'still',
    main: require('../assets/repdb/plank-main.webp'),
    source: 'repdb',
  },
  'side-plank': {
    kind: 'still',
    main: require('../assets/repdb/side-plank-main.webp'),
    source: 'repdb',
  },
  'spine-lumbar-twist-stretch': {
    kind: 'still',
    main: require('../assets/repdb/supine-spinal-twist-main.webp'),
    source: 'repdb',
  },
};

export function getThumbnailSource(exerciseId: string): ImageSourcePropType | null {
  const asset = exerciseAnimations[exerciseId];
  if (!asset) return null;
  return asset.kind === 'poses' ? asset.peak : asset.main;
}
