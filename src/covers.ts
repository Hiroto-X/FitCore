import type { ImageSourcePropType } from 'react-native';
import type { CategoryId } from './types';

/**
 * Compressed studio cover photos extracted from our Stitch Home screen.
 * Categories without a matching cover image render a clean tinted icon header.
 */
export const workoutCovers: Partial<Record<CategoryId, ImageSourcePropType>> = {
  lower: require('../assets/covers/lower.jpg'),
  chest: require('../assets/covers/chest.jpg'),
  core: require('../assets/covers/core.jpg'),
};
