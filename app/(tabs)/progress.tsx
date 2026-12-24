import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BarChart } from '../../src/components/BarChart';
import { ConfirmDialog } from '../../src/components/ConfirmDialog';
import { HistoryCalendar } from '../../src/components/HistoryCalendar';
import { formatMonthYear, toDateKey } from '../../src/date-utils';
import { formatDateTime, formatDurationSummary } from '../../src/guided-utils';
import {
  addMeasurement,
  DEFAULT_SETTINGS,
  deleteMeasurement,
  loadStore,
} from '../../src/storage';
import {
  computeStreaks,
  computeTotals,
  getMonthlyBuckets,
  getWeeklyBuckets,
} from '../../src/storage/logic';
import type { MeasurementEntry, StoredSessionRecord, UserSettings } from '../../src/storage/types';
import { c, radius, space, type as t } from '../../src/theme';
import { Badge, Empty, PrimaryButton, Screen, s } from '../../src/ui';

type ChartRange = 'week' | 'month';

export default function Progress() {
  const [sessions, setSessions] = useState<StoredSessionRecord[]>([]);
  const [measurements, setMeasurements] = useState<MeasurementEntry[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [month, setMonth] = useState(() => new Date());
  const [chartRange, setChartRange] = useState<ChartRange>('week');
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(() => toDateKey(new Date()));

  // Optional measurement inputs (shown only when user enables measurements in Profile).
  const [weightInput, setWeightInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [measurementError, setMeasurementError] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const now = new Date();
  const monthLabel = formatMonthYear(now);

  const refresh = useCallback(async () => {
    const res = await loadStore();
    if (!res.ok) {
      setLoadError(res.error);
      setLoaded(false);
      return;
    }
    setLoadError(null);
    setLoaded(true);
    setSessions(res.data.sessions);
    setMeasurements(res.data.measurements);
    setSettings(res.data.settings);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const totals = useMemo(() => computeTotals(sessions), [sessions]);
  const streaks = useMemo(() => computeStreaks(sessions, now), [sessions]);
  const completedKeys = useMemo(
    () => new Set(sessions.map((x) => toDateKey(new Date(x.endedAtMs)))),
    [sessions],
  );
  const visibleHistorySessions = useMemo(() => {
    if (!selectedDateKey) return sessions;
    return sessions.filter((x) => toDateKey(new Date(x.endedAtMs)) === selectedDateKey);
  }, [sessions, selectedDateKey]);
  const weeklyData = useMemo(
    () =>
      getWeeklyBuckets(sessions, now, 1).map((b) => ({
        key: b.key,
        label: b.label,
        value: b.minutes,
        highlight: b.isToday,
      })),
    [sessions],
  );
  const monthlyData = useMemo(
    () =>
      getMonthlyBuckets(sessions, now, 6).map((b, i, arr) => ({
        key: b.key,
        label: b.label,
        value: b.minutes,
        highlight: i === arr.length - 1,
      })),
    [sessions],
  );

  const handleAddMeasurement = async () => {
    const weight = weightInput.trim() ? Number(weightInput.trim()) : null;
    const height = heightInput.trim() ? Number(heightInput.trim()) : null;
    if (weight === null && height === null) {
      setMeasurementError('Enter weight or height to save.');
      return;
    }
    if ((weight !== null && (!Number.isFinite(weight) || weight <= 0)) || (height !== null && (!Number.isFinite(height) || height <= 0))) {
      setMeasurementError('Values must be positive numbers.');
      return;
    }
    setMeasurementError(null);
    const res = await addMeasurement({
      id: `meas-${Date.now()}`,
      recordedAtMs: Date.now(),
      weightKg: weight,
      heightCm: height,
    });
    if (!res.saved) {
      setMeasurementError(res.error ?? 'Could not save measurement.');
      return;
    }
    setWeightInput('');
    setHeightInput('');
    await refresh();
  };

  const handleDeleteMeasurement = async () => {
    if (!deleteTargetId) return;
    await deleteMeasurement(deleteTargetId);
    setDeleteTargetId(null);
    await refresh();
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={s.h1}>Progress</Text>
        <Text style={s.dim}>{monthLabel}</Text>
      </View>

      {loadError ? (
        <View style={styles.errorCard}>
          <Text style={s.titleMd}>Saved data could not be loaded</Text>
          <Text style={s.dim}>{loadError} Nothing was overwritten. Open Profile to inspect or reset.</Text>
        </View>
      ) : null}

      <View style={styles.metricsCard}>
        <View style={styles.metricCol}>
          <View style={styles.iconCircle}>
            <Ionicons name="trophy-outline" size={18} color={c.primary} />
          </View>
          <Text style={styles.metricValue}>{totals.workouts}</Text>
          <Text style={s.dim}>Workouts</Text>
        </View>
        <View style={styles.metricCol}>
          <View style={styles.iconCircle}>
            <Ionicons name="walk-outline" size={18} color={c.primary} />
          </View>
          <Text style={styles.metricValue}>{totals.exercises}</Text>
          <Text style={s.dim}>Exercises</Text>
        </View>
        <View style={styles.metricCol}>
          <View style={styles.iconCircle}>
            <Ionicons name="time-outline" size={18} color={c.primary} />
          </View>
          <Text style={styles.metricValue}>{totals.minutes}</Text>
          <Text style={s.dim}>Minutes</Text>
        </View>
      </View>

      {/* Weekly / Monthly Chart */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={s.h2}>Activity</Text>
          <Text style={s.dim}>Minutes</Text>
        </View>
        <View style={styles.card}>
          <View style={styles.segmented} accessibilityRole="tablist">
            {(['week', 'month'] as const).map((range) => {
              const selected = chartRange === range;
              return (
                <Pressable
                  key={range}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setChartRange(range)}
                  style={[styles.segmentTab, selected && styles.segmentTabActive]}
                >
                  <Text style={[styles.segmentLabel, selected && styles.segmentLabelActive]}>
                    {range === 'week' ? 'Weekly' : 'Monthly'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <BarChart data={chartRange === 'week' ? weeklyData : monthlyData} unit="min" />
        </View>
      </View>

      {/* History List */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={s.h2}>History</Text>
          {selectedDateKey ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setSelectedDateKey(null)}
              hitSlop={8}
            >
              <Text style={styles.linkText}>Show all</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.card}>
          <HistoryCalendar
            month={month}
            today={now}
            selectedKey={selectedDateKey}
            completedKeys={completedKeys}
            onChangeMonth={setMonth}
            onSelect={(key) => setSelectedDateKey((prev) => (prev === key ? null : key))}
          />
          <View style={styles.divider} />

          {/* Current & Longest Streak */}
          {loaded ? (
            <View style={styles.streakRow}>
              <View style={styles.streakItem}>
                <View style={styles.streakIcon}>
                  <Ionicons name="flame" size={16} color={c.gold} />
                </View>
                <View>
                  <Text style={s.dim}>Current streak</Text>
                  <Text style={styles.streakValue}>
                    {streaks.current} {streaks.current === 1 ? 'day' : 'days'}
                  </Text>
                </View>
              </View>
              <View style={styles.streakDivider} />
              <View style={styles.streakItem}>
                <View style={styles.streakIcon}>
                  <Ionicons name="trophy" size={16} color={c.gold} />
                </View>
                <View>
                  <Text style={s.dim}>Longest streak</Text>
                  <Text style={styles.streakValue}>
                    {streaks.longest} {streaks.longest === 1 ? 'day' : 'days'}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          <View style={styles.divider} />

          {selectedDateKey ? (
            <Text style={s.dimTabular}>Showing workouts for {selectedDateKey}</Text>
          ) : null}

          {visibleHistorySessions.length === 0 ? (
            <View style={styles.emptyHistory}>
              <Text style={s.titleMd}>
                {selectedDateKey && sessions.length > 0 ? 'No workouts on this day' : 'No sessions recorded yet'}
              </Text>
              <Text style={s.dim}>
                {selectedDateKey && sessions.length > 0
                  ? 'Pick a gold-marked day or tap "Show all" to see past sessions.'
                  : 'Finish a Guided or Manual workout to see it here.'}
              </Text>
            </View>
          ) : (
            <View>
              {visibleHistorySessions.map((item, idx) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => router.push(`/history/${encodeURIComponent(item.id)}`)}
                  style={({ pressed }) => [
                    styles.historyRow,
                    idx < visibleHistorySessions.length - 1 && styles.dividerBottom,
                    pressed && { backgroundColor: c.surface },
                  ]}
                >
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={styles.historyTitleRow}>
                      <Text style={s.titleMd}>{item.workoutName}</Text>
                      <Badge label={item.mode === 'manual' ? 'Manual' : 'Guided'} accent />
                    </View>
                    <Text style={s.dimTabular}>
                      {formatDateTime(item.endedAtMs)} · {formatDurationSummary(item.durationMs)}
                    </Text>
                    <Text style={s.dimTabular}>
                      {item.exercisesCompleted} completed
                      {item.status === 'early' ? ' · Ended early' : ''}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={c.dim} />
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </View>

      {/* Optional Private Measurements (off by default) */}
      {settings.measurementsEnabled ? (
        <View style={styles.section}>
          <Text style={s.h2}>Private measurements</Text>
          <View style={styles.card}>
            <Text style={s.dim}>
              Optional local-only log. Stored on this device with no targets or ratings.
            </Text>
            <View style={styles.inputRow}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.inputLabel}>Weight (kg)</Text>
                <TextInput
                  value={weightInput}
                  onChangeText={setWeightInput}
                  keyboardType="decimal-pad"
                  placeholder="Optional"
                  placeholderTextColor={c.muted}
                  style={styles.input}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.inputLabel}>Height (cm)</Text>
                <TextInput
                  value={heightInput}
                  onChangeText={setHeightInput}
                  keyboardType="decimal-pad"
                  placeholder="Optional"
                  placeholderTextColor={c.muted}
                  style={styles.input}
                />
              </View>
            </View>
            {measurementError ? <Text style={styles.errorText}>{measurementError}</Text> : null}
            <PrimaryButton label="Save entry" onPress={() => void handleAddMeasurement()} />

            {measurements.length > 0 ? (
              <View style={styles.measList}>
                {measurements.map((m, idx) => (
                  <View
                    key={m.id}
                    style={[
                      styles.measRow,
                      idx < measurements.length - 1 && styles.dividerBottom,
                    ]}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={s.titleMd}>
                        {[
                          m.weightKg != null ? `${m.weightKg} kg` : null,
                          m.heightCm != null ? `${m.heightCm} cm` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </Text>
                      <Text style={s.dimTabular}>{formatDateTime(m.recordedAtMs)}</Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Delete measurement"
                      onPress={() => setDeleteTargetId(m.id)}
                      hitSlop={8}
                    >
                      <Ionicons name="trash-outline" size={18} color={c.dim} />
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : (
              <Empty
                title="No measurements yet"
                body="Entries you log here stay strictly private on your device."
              />
            )}
          </View>
        </View>
      ) : null}

      <ConfirmDialog
        visible={deleteTargetId !== null}
        title="Delete measurement?"
        body="This entry will be removed permanently from your device."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={() => void handleDeleteMeasurement()}
        onCancel={() => setDeleteTargetId(null)}
      />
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
  errorCard: {
    backgroundColor: c.mainSoft,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.main,
    padding: space.l,
    gap: space.xs,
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
    gap: space.s,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.l,
    gap: space.m,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: c.surfaceContainer,
    borderRadius: radius.pill,
    padding: space.xs,
    gap: space.xs,
  },
  segmentTab: {
    flex: 1,
    paddingVertical: space.s,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentTabActive: {
    backgroundColor: c.main,
  },
  segmentLabel: {
    ...t.labelMd,
    color: c.dim,
  },
  segmentLabelActive: {
    color: c.onMain,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: c.divider,
  },
  dividerBottom: {
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  emptyHistory: {
    gap: space.xs,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingVertical: space.m,
  },
  historyTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    flexWrap: 'wrap',
  },
  linkText: {
    ...t.labelMd,
    color: c.primary,
    fontWeight: '600',
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
  },
  streakItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  streakIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: c.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakValue: {
    ...t.titleMd,
    color: c.text,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  streakDivider: {
    width: 1,
    height: 32,
    backgroundColor: c.divider,
  },
  inputRow: {
    flexDirection: 'row',
    gap: space.m,
  },
  inputLabel: {
    ...t.labelSm,
    color: c.dim,
  },
  input: {
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: radius.md,
    backgroundColor: c.bg,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    color: c.text,
    ...t.bodyMd,
  },
  errorText: {
    ...t.labelSm,
    color: c.primary,
  },
  measList: {
    marginTop: space.xs,
  },
  measRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingVertical: space.m,
  },
});
