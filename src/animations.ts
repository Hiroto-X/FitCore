import type { ImageSourcePropType } from 'react-native';

/**
 * Asset map from exercise id to bundled animation or demo image.
 * Leave entries unset until real assets exist so ExerciseAnimation shows its labelled placeholder.
 */
export const exerciseAnimations: Partial<Record<string, ImageSourcePropType>> = {};
