import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Chip, Screen, WeekStrip, WorkoutCard, s } from '../../src/ui';
import { CategoryId, categories, workouts } from '../../src/data';
import { formatHeaderDate, getCurrentWeekDays } from '../../src/date-utils';
import { c, radius, space } from '../../src/theme';

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const now = new Date();
  const weekDays = useMemo(() => getCurrentWeekDays(now, 1), []);
  const headerDate = formatHeaderDate(now);

  const visibleWorkouts = useMemo(
    () =>
      selectedCategory === 'all'
        ? workouts
        : workouts.filter((w) => w.id === selectedCategory),
    [selectedCategory],
  );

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
