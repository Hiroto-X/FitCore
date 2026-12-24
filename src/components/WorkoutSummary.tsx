import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  buildSessionSnapshot,
  getElapsedActiveMs,
  type ExerciseStepRecord,
  type WorkoutEngineState,
} from '../engine';
import {
  formatDateTime,
  formatDurationSummary,
  getSectionSummaries,
} from '../guided-utils';
import { c, radius, space, type as t } from '../theme';
import { PrimaryButton, s } from '../ui';

export interface WorkoutSummaryProps {
  state: WorkoutEngineState;
  onDone: () => void;
  onRestart: () => void;
}

function formatRecordMeta(record: ExerciseStepRecord): string {
  const parts: string[] = [];
  if (record.totalSets > 1) parts.push(`Set ${record.setNumber}/${record.totalSets}`);
  if (record.side) parts.push(record.side === 'left' ? 'Left' : 'Right');
  if (record.exerciseType === 'repetition' && record.targetReps !== null) {
    parts.push(`${record.targetReps} reps`);
  } else if (record.durationSeconds !== null) {
    parts.push(`${record.durationSeconds} sec`);
  }
  return parts.join(' · ');
}

export function WorkoutSummary({ state, onDone, onRestart }: WorkoutSummaryProps) {
  const { top, bottom } = useSafeAreaInsets();
  const snapshot = buildSessionSnapshot(state);
  const finishedAtMs = snapshot.endedAtMs ?? Date.now();
  const activeMs = getElapsedActiveMs(state, finishedAtMs);
  const sections = getSectionSummaries(snapshot);
  const endedEarly = snapshot.endReason === 'early';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={[
        styles.content,
        { paddingTop: top + space.xl, paddingBottom: Math.max(space.section, bottom + space.l) },
      ]}
    >
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Ionicons
            name={endedEarly ? 'flag-outline' : 'checkmark-circle'}
            size={36}
            color={c.primary}
          />
        </View>
        <Text style={s.displayMobile}>
          {endedEarly ? 'Workout ended' : 'Workout complete'}
        </Text>
        <Text style={s.dim}>{snapshot.workoutName}</Text>
        <Text style={styles.dateText}>{formatDateTime(finishedAtMs)}</Text>
      </View>

      <View style={styles.metricsCard}>
        <View style={styles.metricCol}>
          <Text style={styles.metricValue}>{formatDurationSummary(activeMs)}</Text>
          <Text style={s.dim}>Duration</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricCol}>
          <Text style={styles.metricValue}>{snapshot.completed.length}</Text>
          <Text style={s.dim}>Completed</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricCol}>
          <Text style={styles.metricValue}>{snapshot.skipped.length}</Text>
          <Text style={s.dim}>Skipped</Text>
        </View>
      </View>

      <View style={styles.sectionBlock}>
        <Text style={s.h2}>Sections</Text>
        <View style={styles.card}>
          {sections.map((sec, index) => (
            <View
              key={sec.sectionName}
              style={[styles.row, index < sections.length - 1 && styles.dividerBottom]}
            >
              <Text style={s.titleMd}>{sec.sectionName}</Text>
              <Text style={s.dimTabular}>
                {sec.completed} done · {sec.skipped} skipped / {sec.total}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {snapshot.completed.length > 0 ? (
        <View style={styles.sectionBlock}>
          <Text style={s.h2}>Completed ({snapshot.completed.length})</Text>
          <View style={styles.card}>
            {snapshot.completed.map((rec, index) => (
              <View
                key={`c-${rec.stepKey}`}
                style={[styles.row, index < snapshot.completed.length - 1 && styles.dividerBottom]}
              >
                <Ionicons name="checkmark-circle" size={18} color={c.main} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.titleMd}>{rec.exerciseName}</Text>
                  <Text style={s.dimTabular}>{formatRecordMeta(rec)}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {snapshot.skipped.length > 0 ? (
        <View style={styles.sectionBlock}>
          <Text style={s.h2}>Skipped ({snapshot.skipped.length})</Text>
          <View style={styles.card}>
            {snapshot.skipped.map((rec, index) => (
              <View
                key={`s-${rec.stepKey}`}
                style={[styles.row, index < snapshot.skipped.length - 1 && styles.dividerBottom]}
              >
                <Ionicons name="play-skip-forward" size={16} color={c.dim} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.titleMd}>{rec.exerciseName}</Text>
                  <Text style={s.dimTabular}>{formatRecordMeta(rec)}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.actions}>
        <PrimaryButton label="Done" onPress={onDone} />
        <View style={styles.restartWrap}>
          <Text style={styles.restartLink} onPress={onRestart} accessibilityRole="button">
            Restart workout
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: space.page,
    gap: space.xl,
  },
  hero: {
    alignItems: 'center',
    gap: space.xs,
  },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: c.mainSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
  },
  dateText: {
    ...t.labelMd,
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
  sectionBlock: {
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
    justifyContent: 'space-between',
    gap: space.m,
    paddingVertical: space.m,
  },
  dividerBottom: {
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  actions: {
    gap: space.m,
    paddingTop: space.xs,
  },
  restartWrap: {
    alignItems: 'center',
    paddingVertical: space.xs,
  },
  restartLink: {
    ...t.labelLg,
    color: c.primary,
  },
});
