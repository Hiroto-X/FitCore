import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { exerciseAnimations } from '../../src/animations';
import { exercises, workouts } from '../../src/data';
import { c, radius, space, type as t } from '../../src/theme';
import { Screen, s } from '../../src/ui';

const REPDB_URL = 'https://repdb.co';

export default function Profile() {
  const demoCount = exercises.filter((e) => exerciseAnimations[e.id] !== undefined).length;
  const placeholderCount = exercises.length - demoCount;

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={s.h1}>Profile</Text>
      </View>

      <View style={styles.statusCard}>
        <View style={styles.iconBox}>
          <Ionicons name="phone-portrait-outline" size={20} color={c.primary} />
        </View>
        <View style={{ flex: 1, gap: space.xs }}>
          <Text style={s.titleLg}>On-device only</Text>
          <Text style={s.dim}>
            No account or cloud sync. Local workout settings arrive in Phase 4.
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.groupLabel}>About this app</Text>
        <View style={styles.groupCard}>
          <View style={[styles.groupRow, styles.dividerBottom]}>
            <View style={styles.rowLeft}>
              <View style={styles.iconBox}>
                <Ionicons name="barbell-outline" size={20} color={c.primary} />
              </View>
              <Text style={s.titleMd}>Workouts</Text>
            </View>
            <Text style={s.dimTabular}>{workouts.length}</Text>
          </View>

          <View style={[styles.groupRow, styles.dividerBottom]}>
            <View style={styles.rowLeft}>
              <View style={styles.iconBox}>
                <Ionicons name="book-outline" size={20} color={c.primary} />
              </View>
              <Text style={s.titleMd}>Exercises</Text>
            </View>
            <Text style={s.dimTabular}>{exercises.length}</Text>
          </View>

          <View style={[styles.groupRow, styles.dividerBottom]}>
            <View style={styles.rowLeft}>
              <View style={styles.iconBox}>
                <Ionicons name="images-outline" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.titleMd}>Exercise demos</Text>
                <Text style={s.dimTabular}>
                  {demoCount} RepDB · {placeholderCount} pending
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.groupRow}>
            <View style={styles.rowLeft}>
              <View style={styles.iconBox}>
                <Ionicons name="information-circle-outline" size={20} color={c.primary} />
              </View>
              <Text style={s.titleMd}>Version</Text>
            </View>
            <Text style={s.dimTabular}>1.0.0</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.groupLabel}>Credits</Text>
        <View style={styles.groupCard}>
          <Pressable
            accessibilityRole="link"
            onPress={() => {
              void Linking.openURL(REPDB_URL);
            }}
            style={({ pressed }) => [
              styles.groupRow,
              pressed && { backgroundColor: c.surface },
            ]}
          >
            <View style={[styles.rowLeft, { flex: 1 }]}>
              <View style={styles.iconBox}>
                <Ionicons name="open-outline" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.titleMd}>Exercise data by RepDB (repdb.co)</Text>
                <Text style={s.dim}>
                  Flat illustrations bundled for matched exercises.
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.dim} />
          </Pressable>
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
  },
  statusCard: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.l,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.m,
  },
  section: {
    gap: space.s,
  },
  groupLabel: {
    ...t.labelMd,
    color: c.dim,
    paddingHorizontal: space.xs,
  },
  groupCard: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    overflow: 'hidden',
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.m,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    flex: 1,
  },
  dividerBottom: {
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: c.mainSoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
