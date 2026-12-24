import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { CategoryId, ExerciseType, categories, exercises } from '../../src/data';
import { filterExercises } from '../../src/exercise-utils';
import { Chip, Empty, ExerciseRow, s } from '../../src/ui';
import { c, radius, space } from '../../src/theme';

const TYPE_OPTIONS: { id: ExerciseType | 'all'; label: string }[] = [
  { id: 'all', label: 'All types' },
  { id: 'repetition', label: 'Reps' },
  { id: 'time', label: 'Timed' },
  { id: 'stretch', label: 'Stretch' },
];

export default function Library() {
  const { top } = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryId | 'all'>('all');
  const [type, setType] = useState<ExerciseType | 'all'>('all');

  const filtered = useMemo(
    () => filterExercises(exercises, { query, category, type }),
    [query, category, type],
  );

  const hasFilters = query.trim().length > 0 || category !== 'all' || type !== 'all';

  const clearFilters = () => {
    setQuery('');
    setCategory('all');
    setType('all');
  };

  return (
    <View style={[styles.container, { paddingTop: top + space.xl }]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={s.h1}>Library</Text>
          <Text style={s.dimTabular}>
            {filtered.length} {filtered.length === 1 ? 'exercise' : 'exercises'}
            {hasFilters ? ` of ${exercises.length}` : ''}
          </Text>
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={c.dim} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search exercises, muscles, equipment"
            placeholderTextColor={c.dim}
            style={styles.searchInput}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Search exercises"
          />
          {query.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => setQuery('')}
              hitSlop={8}
            >
              <Ionicons name="close-circle" size={18} color={c.dim} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          keyboardShouldPersistTaps="handled"
        >
          <Chip label="All" selected={category === 'all'} onPress={() => setCategory('all')} />
          {categories.map((cat) => (
            <Chip
              key={cat.id}
              label={cat.shortName}
              selected={category === cat.id}
              onPress={() => setCategory(cat.id)}
            />
          ))}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          keyboardShouldPersistTaps="handled"
        >
          {TYPE_OPTIONS.map((opt) => (
            <Chip
              key={opt.id}
              label={opt.label}
              selected={type === opt.id}
              onPress={() => setType(opt.id)}
            />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        renderItem={({ item, index }) => {
          const isFirst = index === 0;
          const isLast = index === filtered.length - 1;
          return (
            <View
              style={[
                styles.rowCardSlice,
                isFirst && styles.rowCardTop,
                isLast && styles.rowCardBottom,
              ]}
            >
              <ExerciseRow
                exercise={item}
                showDivider={!isLast}
                onPress={() => router.push(`/exercise/${item.id}`)}
              />
            </View>
          );
        }}
        ListEmptyComponent={
          <Empty
            title="No matching exercises"
            body="Try a different search term or reset your filters."
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.bg,
  },
  header: {
    paddingHorizontal: space.page,
    paddingBottom: space.l,
    gap: space.m,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space.m,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: radius.pill,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
  },
  searchInput: {
    flex: 1,
    color: c.text,
    fontSize: 14,
    padding: 0,
  },
  chipRow: {
    flexDirection: 'row',
    gap: space.s,
  },
  listContent: {
    paddingHorizontal: space.page,
    paddingBottom: space.section,
  },
  rowCardSlice: {
    backgroundColor: c.card,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: c.line,
    paddingHorizontal: space.m,
  },
  rowCardTop: {
    borderTopWidth: 1,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  rowCardBottom: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
});
