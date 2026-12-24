import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Chip, PrimaryButton, Screen, WeekStrip, WorkoutCard, s } from '../../src/ui';
import { CategoryId, categories, workouts } from '../../src/data';
import { formatHeaderDate, getCurrentWeekDays } from '../../src/date-utils';
import { getCompletedExercisePosition } from '../../src/guided-utils';
import { getManualProgress } from '../../src/manual';
import {
  clearActiveSession,
  loadAnyActiveSession,
  type StoredActiveSession,
} from '../../src/session-storage';
import { c, radius, space, type as t } from '../../src/theme';

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [savedSession, setSavedSession] = useState<StoredActiveSession | null>(null);
  const now = new Date();
  const weekDays = useMemo(() => getCurrentWeekDays(now, 1), []);
  const headerDate = formatHeaderDate(now);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void loadAnyActiveSession().then((session) => {
        if (active) setSavedSession(session);
      });
      return () => {
        active = false;
      };
    }, []),
  );

  const visibleWorkouts = useMemo(
    () =>
      selectedCategory === 'all'
        ? workouts
        : workouts.filter((w) => w.id === selectedCategory),
    [selectedCategory],
  );

  const handleDiscard = async () => {
    await clearActiveSession();
    setSavedSession(null);
  };

  const renderResumeMeta = (session: StoredActiveSession): string => {
    if (session.mode === 'manual') {
      const p = getManualProgress(session.state);
      return `Manual · ${p.setsCompleted}/${p.totalSets} sets done`;
    }
    const pos = getCompletedExercisePosition(session.state);
    return `Guided · Exercise ${pos.current}/${pos.total}`;
  };

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logoMark}>
            <Ionicons name="barbell" size={18} color={c.onMain} />
          </View>
          <Text style={s.h1}>FitCore</Text>
        </View>
        <Text style={s.dimTabular}>{headerDate}</Text>
      </View>

      {savedSession ? (
        <View style={styles.resumeCard}>
          <View style={styles.resumeTop}>
            <View style={styles.resumeIcon}>
              <Ionicons
                name={
                  savedSession.mode === 'guided' && savedSession.state.status === 'paused'
                    ? 'pause'
                    : 'play'
                }
                size={18}
                color={c.primary}
              />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.resumeTag}>
                {savedSession.mode === 'manual'
                  ? 'Manual session in progress'
                  : savedSession.state.status === 'paused'
                    ? 'Paused workout'
                    : 'Workout in progress'}
              </Text>
              <Text style={s.titleLg}>{savedSession.state.workoutName}</Text>
              <Text style={s.dimTabular}>{renderResumeMeta(savedSession)}</Text>
            </View>
          </View>
          <View style={styles.resumeActions}>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label="Resume"
                onPress={() =>
                  router.push({
                    pathname:
                      savedSession.mode === 'manual'
                        ? '/workout/manual/[id]'
                        : '/workout/play/[id]',
                    params: { id: savedSession.state.workoutId, resume: '1' },
                  })
                }
              />
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => void handleDiscard()}
              style={({ pressed }) => [styles.discardBtn, pressed && { backgroundColor: c.surfaceContainer }]}
            >
              <Text style={styles.discardText}>Discard</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <WeekStrip days={weekDays} />

      <View style={styles.chipRow}>
        <Chip
          label="All"
          selected={selectedCategory === 'all'}
          onPress={() => setSelectedCategory('all')}
        />
        {categories.map((cat) => (
          <Chip
            key={cat.id}
            label={cat.shortName}
            selected={selectedCategory === cat.id}
            onPress={() => setSelectedCategory(cat.id)}
          />
        ))}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={s.h2}>Workouts</Text>
          <Text style={s.labelMd}>
            {visibleWorkouts.length} {visibleWorkouts.length === 1 ? 'session' : 'sessions'}
          </Text>
        </View>
        <View style={styles.cardList}>
          {visibleWorkouts.map((w) => (
            <WorkoutCard key={w.id} w={w} />
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.m,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
  },
  logoMark: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: c.main,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeCard: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.main,
    padding: space.l,
    gap: space.m,
  },
  resumeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
  },
  resumeIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: c.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeTag: {
    ...t.labelSm,
    color: c.primary,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  resumeActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  discardBtn: {
    minHeight: 52,
    borderRadius: radius.pill,
    paddingHorizontal: space.l,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surface,
  },
  discardText: {
    ...t.labelLg,
    color: c.dim,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.s,
  },
  section: {
    gap: space.l,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  cardList: {
    gap: space.l,
  },
});
