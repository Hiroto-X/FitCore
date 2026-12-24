import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  buildManualSessionSummary,
  type ManualExerciseEntry,
  type ManualSessionState,
} from '../manual';
import { formatDateTime, formatDurationSummary } from '../guided-utils';
import { c, radius, space, type as t } from '../theme';
import { Badge, PrimaryButton, s } from '../ui';

export interface ManualSummaryProps {
  state: ManualSessionState;
  onDone: () => void;
}

function entryMeta(entry: ManualExerciseEntry): string {
  const doneSets = entry.sets.filter((x) => x.completed).length;
  const target =
    entry.exerciseType === 'repetition'
      ? `${entry.targetReps ?? 0} reps`
      : `${entry.targetSeconds ?? 0} sec`;
  const side = entry.perSide ? ' each side' : '';
  return `${doneSets}/${entry.sets.length} sets · ${target}${side} · ${entry.restSeconds}s rest`;
}

export function ManualSummary({ state, onDone }: ManualSummaryProps) {
  const { top, bottom } = useSafeAreaInsets();
  const summary = buildManualSessionSummary(state);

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
          <Ionicons name="checkmark-circle" size={36} color={c.primary} />
        </View>
        <Badge label="Manual mode" accent />
        <Text style={s.displayMobile}>Session saved</Text>
        <Text style={s.dim}>{summary.workoutName}</Text>
        <Text style={styles.dateText}>{formatDateTime(summary.endedAtMs)}</Text>
      </View>

      <View style={styles.metricsCard}>
        <View style={styles.metricCol}>
          <Text style={styles.metricValue}>{formatDurationSummary(summary.durationMs)}</Text>
          <Text style={s.dim}>Duration</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricCol}>
          <Text style={styles.metricValue}>
            {summary.setsCompleted}/{summary.totalActiveSets}
          </Text>
          <Text style={s.dim}>Sets done</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricCol}>
          <Text style={styles.metricValue}>{summary.completed.length}</Text>
          <Text style={s.dim}>Done</Text>
        </View>
      </View>

      <View style={styles.countsRow}>
        <View style={styles.countChip}>
          <Text style={styles.countChipValue}>{summary.skipped.length}</Text>
          <Text style={s.dim}>Skipped</Text>
        </View>
        <View style={styles.countChip}>
          <Text style={styles.countChipValue}>{summary.removed.length}</Text>
          <Text style={s.dim}>Removed</Text>
        </View>
        <View style={styles.countChip}>
          <Text style={styles.countChipValue}>{summary.incomplete.length}</Text>
          <Text style={s.dim}>Unchecked</Text>
        </View>
      </View>

      {summary.completed.length > 0 ? (
        <View style={styles.sectionBlock}>
          <Text style={s.h2}>Completed ({summary.completed.length})</Text>
          <View style={styles.card}>
            {summary.completed.map((entry, idx) => (
              <View
                key={`c-${entry.entryId}`}
                style={[styles.row, idx < summary.completed.length - 1 && styles.dividerBottom]}
              >
                <Ionicons name="checkmark-circle" size={18} color={c.main} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.titleMd}>{entry.exerciseName}</Text>
                  <Text style={s.dimTabular}>{entryMeta(entry)}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {summary.skipped.length > 0 ? (
        <View style={styles.sectionBlock}>
          <Text style={s.h2}>Skipped ({summary.skipped.length})</Text>
          <View style={styles.card}>
            {summary.skipped.map((entry, idx) => (
              <View
                key={`s-${entry.entryId}`}
                style={[styles.row, idx < summary.skipped.length - 1 && styles.dividerBottom]}
              >
                <Ionicons name="play-skip-forward" size={16} color={c.dim} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.titleMd}>{entry.exerciseName}</Text>
                  <Text style={s.dimTabular}>{entryMeta(entry)}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {summary.removed.length > 0 ? (
        <View style={styles.sectionBlock}>
          <Text style={s.h2}>Removed ({summary.removed.length})</Text>
          <View style={styles.card}>
            {summary.removed.map((entry, idx) => (
              <View
                key={`r-${entry.entryId}`}
                style={[styles.row, idx < summary.removed.length - 1 && styles.dividerBottom]}
              >
                <Ionicons name="trash-outline" size={16} color={c.dim} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.titleMd}>{entry.exerciseName}</Text>
                  <Text style={s.dim}>Removed from this session only</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.actions}>
        <PrimaryButton label="Done" onPress={onDone} />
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
  countsRow: {
    flexDirection: 'row',
    gap: space.s,
  },
  countChip: {
    flex: 1,
    backgroundColor: c.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.line,
    paddingVertical: space.m,
    alignItems: 'center',
    gap: 2,
  },
  countChipValue: {
    ...t.titleLg,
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
    gap: space.m,
    paddingVertical: space.m,
  },
  dividerBottom: {
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  actions: {
    paddingTop: space.xs,
  },
});
