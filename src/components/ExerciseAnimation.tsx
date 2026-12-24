import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { exerciseAnimations } from '../animations';
import { c, space } from '../theme';
import type { ExerciseType } from '../types';

export interface ExerciseAnimationProps {
  exerciseId: string;
  exerciseName: string;
  type: ExerciseType;
  accentColor?: string;
}

function iconForType(type: ExerciseType): 'repeat' | 'timer-outline' | 'body-outline' {
  switch (type) {
    case 'repetition':
      return 'repeat';
    case 'time':
      return 'timer-outline';
    case 'stretch':
      return 'body-outline';
  }
}

export function ExerciseAnimation({
  exerciseId,
  exerciseName,
  type,
  accentColor = c.main,
}: ExerciseAnimationProps) {
  const source = exerciseAnimations[exerciseId];

  if (source) {
    return (
      <View style={styles.container}>
        <Image
          source={source}
          style={styles.media}
          resizeMode="contain"
          accessibilityLabel={`Demonstration for ${exerciseName}`}
        />
      </View>
    );
  }

  return (
    <View
      style={[styles.container, styles.placeholder]}
      accessibilityLabel={`No demo yet for ${exerciseName}`}
    >
      <View style={[styles.iconRing, { borderColor: accentColor }]}>
        <Ionicons name={iconForType(type)} size={32} color={accentColor} />
      </View>
      <Text style={styles.placeholderLabel}>No demo yet</Text>
      <Text style={styles.placeholderSub} numberOfLines={2}>
        Animation asset for {exerciseName} has not been added yet.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    aspectRatio: 16 / 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.card,
    overflow: 'hidden',
  },
  media: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.l,
    gap: space.s,
    borderStyle: 'dashed',
  },
  iconRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.bg,
  },
  placeholderLabel: {
    color: c.text,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  placeholderSub: {
    color: c.dim,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
});
