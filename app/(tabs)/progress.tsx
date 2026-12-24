import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatMonthYear, getCurrentWeekDays } from '../../src/date-utils';
import { c, radius, space, type as t } from '../../src/theme';
import { Screen, WeekStrip, s } from '../../src/ui';

export default function Progress() {
  const now = new Date();
  const monthLabel = formatMonthYear(now);
  const weekDays = useMemo(() => getCurrentWeekDays(now, 0), []);

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={s.h1}>Progress</Text>
        <Text style={s.dim}>{monthLabel}</Text>
      </View>

      <View style={styles.metricsCard}>
        <View style={styles.metricCol}>
          <View style={styles.iconCircle}>
            <Ionicons name="trophy-outline" size={18} color={c.primary} />
          </View>
          <Text style={styles.metricValue}>0</Text>
          <Text style={s.dim}>Workouts</Text>
        </View>
        <View style={styles.metricCol}>
          <View style={styles.iconCircle}>
            <Ionicons name="walk-outline" size={18} color={c.primary} />
          </View>
          <Text style={styles.metricValue}>0</Text>
          <Text style={s.dim}>Exercises</Text>
        </View>
        <View style={styles.metricCol}>
          <View style={styles.iconCircle}>
            <Ionicons name="time-outline" size={18} color={c.primary} />
          </View>
          <Text style={styles.metricValue}>0</Text>
          <Text style={s.dim}>Minutes</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={s.h2}>History</Text>
        <View style={styles.historyCard}>
          <WeekStrip days={weekDays} bordered={false} />
          <View style={styles.historyDivider} />
          <View style={styles.emptyHistory}>
            <Text style={s.titleMd}>No sessions recorded yet</Text>
            <Text style={s.dim}>
              Completed workouts and history will appear here once local storage is added in Phase 4.
            </Text>
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space.m,
  },
  metricsCard: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.m,
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
    gap: space.xs,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: c.mainSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricValue: {
    ...t.headlineLg,
    color: c.text,
    fontVariant: ['tabular-nums'],
  },
  section: {
    gap: space.m,
  },
  historyCard: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.l,
    gap: space.l,
  },
  historyDivider: {
    height: 1,
    backgroundColor: c.divider,
  },
  emptyHistory: {
    gap: space.xs,
  },
});
