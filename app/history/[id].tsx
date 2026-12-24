import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { formatDateTime, formatDurationSummary } from '../../src/guided-utils';
import { loadStore } from '../../src/storage';
import type { SessionExerciseSnapshot, StoredSessionRecord } from '../../src/storage/types';
import { c, radius, space, type as t } from '../../src/theme';
import { Badge, Empty, s } from '../../src/ui';

function snapshotMeta(item: SessionExerciseSnapshot): string {
  const parts: string[] = [];
  if (item.sets > 1 || item.completedSets > 0) {
    parts.push(`${item.completedSets}/${item.sets} sets`);
  }
  if (item.exerciseType === 'repetition' && item.targetReps !== null) {
    parts.push(`${item.targetReps} reps`);
  } else if (item.targetSeconds !== null) {
    parts.push(`${item.targetSeconds}s`);
  }
  if (item.perSide) parts.push('each side');
  if (item.restSeconds > 0) parts.push(`${item.restSeconds}s rest`);
  return parts.join(' · ');
}

export default function HistoryDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { top, bottom } = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [record, setRecord] = useState<StoredSessionRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadStore().then((res) => {
      if (!active) return;
      if (!res.ok) {
        setError(res.error);
      } else {
        setRecord(res.data.sessions.find((x) => x.id === id) ?? null);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <View style={[styles.centered, { paddingTop: top }]}>
        <ActivityIndicator size="large" color={c.main} />
      </View>
    );
  }

  if (error || !record) {
    return (
      <View style={[styles.notFound, { paddingTop: top + space.xl }]}>
        <Empty
          title={error ? 'Could not load session' : 'Session not found'}
          body={error ?? 'Go back to Progress to pick another session.'}
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={[
        styles.content,
        { paddingTop: top + space.m, paddingBottom: Math.max(space.section, bottom + space.l) },
      ]}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && { backgroundColor: c.surface }]}
        >
          <Ionicons name="arrow-back" size={20} color={c.text} />
        </Pressable>
        <Text style={s.titleLg}>Session detail</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={{ gap: space.xs }}>
        <Text style={s.displayMobile}>{record.workoutName}</Text>
        <Text style={styles.dateText}>{formatDateTime(record.endedAtMs)}</Text>
        <View style={s.badgeRow}>
          <Badge label={record.mode === 'manual' ? 'Manual' : 'Guided'} accent />
          <Badge label={record.status === 'early' ? 'Ended early' : 'Completed'} />
        </View>
      </View>

      <View style={styles.metricsCard}>
        <View style={styles.metricCol}>
          <Text style={styles.metricValue}>{formatDurationSummary(record.durationMs)}</Text>
          <Text style={s.dim}>Duration</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricCol}>
          <Text style={styles.metricValue}>{record.exercisesCompleted}</Text>
          <Text style={s.dim}>Completed</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricCol}>
          <Text style={styles.metricValue}>{record.exercisesSkipped}</Text>
          <Text style={s.dim}>Skipped</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={s.h2}>Exercise snapshot</Text>
        <View style={styles.card}>
          {record.settingsSnapshot.map((item, idx) => (
            <View
              key={`${item.exerciseId}-${idx}`}
              style={[
                styles.row,
                idx < record.settingsSnapshot.length - 1 && styles.dividerBottom,
              ]}
            >
              <Ionicons
                name={
                  item.removed
                    ? 'trash-outline'
                    : item.skipped
                      ? 'play-skip-forward'
                      : item.completedSets > 0
                        ? 'checkmark-circle'
                        : 'ellipse-outline'
                }
                size={18}
                color={
                  item.completedSets > 0 && !item.skipped && !item.removed ? c.main : c.dim
                }
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.titleMd}>{item.exerciseName}</Text>
                <Text style={s.dimTabular}>
                  {item.removed
                    ? 'Removed from session'
                    : item.skipped
                      ? `Skipped · ${snapshotMeta(item)}`
                      : snapshotMeta(item)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    backgroundColor: c.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFound: {
    flex: 1,
    backgroundColor: c.bg,
    padding: space.page,
  },
  content: {
    paddingHorizontal: space.page,
    gap: space.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateText: {
    ...t.bodyMd,
    color: c.dim,
    fontVariant: ['tabular-nums'],
  },
  metricsCard: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    paddingVertical: space.l,
    paddingHorizontal: space.m,
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
    gap: space.xs,
  },
  metricDivider: {
    width: 1,
    height: 36,
    backgroundColor: c.divider,
  },
  metricValue: {
    ...t.headlineMd,
    color: c.text,
    fontVariant: ['tabular-nums'],
  },
  section: {
    gap: space.s,
  },
  card: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    paddingHorizontal: space.l,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingVertical: space.m,
  },
  dividerBottom: {
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
});
