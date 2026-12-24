import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Empty, Screen, s } from '../../src/ui';
import { c, radius, space } from '../../src/theme';

const REPDB_URL = 'https://repdb.co';

export default function Profile() {
  return (
    <Screen>
      <View style={{ gap: space.xs }}>
        <Text style={s.h1}>Profile</Text>
        <Text style={s.dim}>App settings and credits.</Text>
      </View>

      <Empty
        title="Settings not built yet"
        body="Local preferences arrive with storage in Phase 4."
      />

      <View style={styles.creditsCard}>
        <Text style={s.h2}>Credits</Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => {
            void Linking.openURL(REPDB_URL);
          }}
          style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.7 }]}
        >
          <View style={styles.iconBox}>
            <Ionicons name="open-outline" size={20} color={c.main} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.rowTitle}>Exercise data by RepDB (repdb.co)</Text>
            <Text style={s.dim}>Flat exercise illustrations used for matched demos.</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.iconMuted} />
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  creditsCard: {
    backgroundColor: c.surface,
    borderRadius: radius.l,
    padding: space.m,
    gap: space.s,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingTop: space.xs,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.m,
    backgroundColor: c.mainSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
