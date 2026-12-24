import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatMonthYear, getMonthGrid, toDateKey } from '../date-utils';
import { c, radius, space, type as t } from '../theme';

const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function HistoryCalendar({
  month,
  today,
  selectedKey,
  completedKeys,
  onChangeMonth,
  onSelect,
}: {
  /** Any day in the month to show. */
  month: Date;
  today: Date;
  selectedKey: string | null;
  completedKeys: ReadonlySet<string>;
  onChangeMonth: (month: Date) => void;
  onSelect: (key: string) => void;
}) {
  const year = month.getFullYear();
  const index = month.getMonth();
  const todayKey = toDateKey(today);
  const atCurrentMonth = year === today.getFullYear() && index === today.getMonth();

  const arrow = (step: -1 | 1, disabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={step < 0 ? 'Previous month' : 'Next month'}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => onChangeMonth(new Date(year, index + step, 1))}
      style={[styles.arrow, disabled && styles.faded]}
    >
      <Ionicons name={step < 0 ? 'chevron-back' : 'chevron-forward'} size={20} color={c.text} />
    </Pressable>
  );

  return (
    <View>
      <View style={styles.header}>
        {arrow(-1, false)}
        <Text style={styles.title}>{formatMonthYear(month)}</Text>
        {arrow(1, atCurrentMonth)}
      </View>
      <View style={styles.grid}>
        {LETTERS.map((letter, i) => (
          <Text key={`letter-${i}`} style={[styles.cell, styles.letter]}>
            {letter}
          </Text>
        ))}
        {getMonthGrid(year, index).map((date, i) => {
          if (!date) return <View key={`pad-${i}`} style={styles.cell} />;
          const key = toDateKey(date);
          const done = completedKeys.has(key);
          const isToday = key === todayKey;
          const selected = key === selectedKey;
          const future = key > todayKey;
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={[
                date.toDateString(),
                isToday ? 'today' : null,
                done ? 'workout completed' : null,
              ]
                .filter(Boolean)
                .join(', ')}
              accessibilityState={{ selected, disabled: future }}
              disabled={future}
              onPress={() => onSelect(key)}
              style={styles.cell}
            >
              {/* Selected: blue ring. Workout: gold fill. Today: blue bold number and dot. */}
              <View style={[styles.ring, selected && styles.ringSelected]}>
                <View style={[styles.circle, done && styles.circleDone]}>
                  <Text
                    style={[
                      styles.number,
                      isToday && styles.numberToday,
                      done && styles.numberDone,
                      future && styles.faded,
                    ]}
                  >
                    {date.getDate()}
                  </Text>
                </View>
              </View>
              <View style={[styles.dot, isToday && styles.dotToday]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { ...t.titleMd, color: c.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 2 },
  letter: { ...t.labelSm, color: c.muted, textAlign: 'center' },
  ring: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringSelected: { borderColor: c.main },
  circle: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleDone: { backgroundColor: c.gold },
  number: { ...t.bodyMd, color: c.text, fontVariant: ['tabular-nums'] },
  numberToday: { color: c.primary, fontWeight: '800' },
  numberDone: { color: c.onGold },
  dot: { width: 5, height: 5, borderRadius: radius.pill, marginTop: space.xs / 2 },
  dotToday: { backgroundColor: c.primary },
  faded: { opacity: 0.35 },
});
