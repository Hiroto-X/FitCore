import { useEffect, useRef } from 'react';
import { Animated, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { exerciseAnimations } from '../animations';
import { c, radius, space, type as t } from '../theme';
import type { ExerciseType } from '../types';

export interface ExerciseAnimationProps {
  exerciseId: string;
  exerciseName: string;
  type: ExerciseType;
  enabled?: boolean;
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
  enabled = true,
}: ExerciseAnimationProps) {
  const asset = enabled ? exerciseAnimations[exerciseId] : undefined;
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
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.delay(550),
        Animated.timing(progress, {
          toValue: 0,
          duration: 380,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [asset, progress]);

  if (!enabled) {
    return (
      <View
        style={[styles.container, styles.placeholder]}
        accessibilityLabel={`Demo hidden for ${exerciseName}`}
      >
        <View style={styles.iconRing}>
          <Ionicons name="eye-off-outline" size={26} color={c.dim} />
        </View>
        <Text style={styles.placeholderLabel}>Demos turned off</Text>
        <Text style={styles.placeholderSub}>Enable exercise demos in Profile settings.</Text>
      </View>
    );
  }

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
        <Ionicons name={iconForType(type)} size={28} color={c.primary} />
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
    height: 224,
    borderRadius: radius.xl,
    backgroundColor: c.demoBg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  layer: {
    ...StyleSheet.absoluteFill,
  },
  media: {
    width: '100%',
    height: '100%',
  },
  credit: {
    ...t.labelSm,
    color: c.dim,
    textAlign: 'right',
  },
  placeholder: {
    padding: space.xl,
    gap: space.s,
    backgroundColor: c.mainSoft,
    borderWidth: 1,
    borderColor: c.line,
    borderStyle: 'dashed',
  },
  iconRing: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: c.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderLabel: {
    ...t.titleMd,
    color: c.text,
  },
  placeholderSub: {
    ...t.bodyMd,
    color: c.dim,
    textAlign: 'center',
  },
});
