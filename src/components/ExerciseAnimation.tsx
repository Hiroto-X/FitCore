import { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { exerciseAnimations } from '../animations';
import { c, radius, space } from '../theme';
import type { ExerciseType } from '../types';

export interface ExerciseAnimationProps {
  exerciseId: string;
  exerciseName: string;
  type: ExerciseType;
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
}: ExerciseAnimationProps) {
  const asset = exerciseAnimations[exerciseId];
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!asset || asset.kind !== 'poses') {
      progress.setValue(0);
      return;
    }

    progress.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(550),
        Animated.timing(progress, {
          toValue: 1,
          duration: 380,
          useNativeDriver: true,
        }),
        Animated.delay(550),
        Animated.timing(progress, {
          toValue: 0,
          duration: 380,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [asset, progress]);

  if (asset?.kind === 'poses') {
    const startOpacity = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 0],
    });
    return (
      <View style={styles.wrapper}>
        <View
          style={styles.container}
          accessibilityLabel={`Animated demonstration for ${exerciseName}`}
        >
          <Animated.Image
            source={asset.start}
            style={[styles.media, styles.layer, { opacity: startOpacity }]}
            resizeMode="contain"
          />
          <Animated.Image
            source={asset.peak}
            style={[styles.media, styles.layer, { opacity: progress }]}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.credit}>Exercise data by RepDB (repdb.co)</Text>
      </View>
    );
  }

  if (asset?.kind === 'still') {
    return (
      <View style={styles.wrapper}>
        <View style={styles.container}>
          <Image
            source={asset.main}
            style={styles.media}
            resizeMode="contain"
            accessibilityLabel={`Demonstration for ${exerciseName}`}
          />
        </View>
        <Text style={styles.credit}>Exercise data by RepDB (repdb.co)</Text>
      </View>
    );
  }

  return (
    <View
      style={[styles.container, styles.placeholder]}
      accessibilityLabel={`No demo yet for ${exerciseName}`}
    >
      <View style={styles.iconRing}>
        <Ionicons name={iconForType(type)} size={30} color={c.main} />
      </View>
      <Text style={styles.placeholderLabel}>No demo yet</Text>
      <Text style={styles.placeholderSub} numberOfLines={2}>
        Illustration for {exerciseName} has not been added yet.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: space.xs,
  },
  container: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.l,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.surface,
    overflow: 'hidden',
  },
  layer: {
    ...StyleSheet.absoluteFill,
  },
  media: {
    width: '100%',
    height: '100%',
  },
  credit: {
    color: c.dim,
    fontSize: 12,
    textAlign: 'right',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.l,
    gap: space.s,
    borderStyle: 'dashed',
  },
  iconRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: c.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.bg,
  },
  placeholderLabel: {
    color: c.text,
    fontSize: 16,
    fontWeight: '700',
  },
  placeholderSub: {
    color: c.dim,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
});
