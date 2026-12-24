import { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { categories, exercises, type CategoryId, type Exercise } from '../data';
import { filterExercises } from '../exercise-utils';
import { c, radius, space, type as t } from '../theme';
import { Chip, Empty, ExerciseRow, s } from '../ui';

export interface LibraryPickerModalProps {
  visible: boolean;
  onSelect: (exercise: Exercise) => void;
  onClose: () => void;
}

export function LibraryPickerModal({ visible, onSelect, onClose }: LibraryPickerModalProps) {
  const { top, bottom } = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryId | 'all'>('all');

  const filtered = useMemo(
    () => filterExercises(exercises, { query, category, type: 'all' }),
    [query, category],
  );

  const handleClose = () => {
    setQuery('');
    setCategory('all');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <View style={[styles.container, { paddingTop: top + space.l }]}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Text style={s.h2}>Add exercise</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close exercise picker"
              onPress={handleClose}
              style={({ pressed }) => [styles.closeBtn, pressed && { backgroundColor: c.surface }]}
            >
              <Ionicons name="close" size={22} color={c.text} />
            </Pressable>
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
            />
            {query.length > 0 ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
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
        </View>

        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(space.xl, bottom + space.l) },
          ]}
          renderItem={({ item, index }) => (
            <ExerciseRow
              exercise={item}
              showDivider={index < filtered.length - 1}
              onPress={() => {
                setQuery('');
                setCategory('all');
                onSelect(item);
              }}
            />
          )}
          ListEmptyComponent={
            <Empty
              title="No matching exercises"
              body="Try another search term or clear the category filter."
              actionLabel="Clear filters"
              onAction={() => {
                setQuery('');
                setCategory('all');
              }}
            />
          }
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.bg,
  },
  header: {
    paddingHorizontal: space.page,
    paddingBottom: space.m,
    gap: space.m,
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.line,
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
    ...t.bodyMd,
    padding: 0,
  },
  chipRow: {
    flexDirection: 'row',
    gap: space.s,
  },
  listContent: {
    paddingHorizontal: space.page,
  },
});
