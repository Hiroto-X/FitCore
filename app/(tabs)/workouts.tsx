import { StyleSheet, Text, View } from 'react-native';
import { Screen, WorkoutCard, s } from '../../src/ui';
import { workouts } from '../../src/data';
import { space } from '../../src/theme';

export default function Workouts() {
  return (
    <Screen>
      <View style={styles.header}>
        <Text style={s.h1}>Workouts</Text>
        <Text style={s.dim}>Choose a routine to preview its sections and exercises.</Text>
      </View>
      <View style={styles.list}>
        {workouts.map((w) => (
          <WorkoutCard key={w.id} w={w} />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: space.xs,
  },
  list: {
    gap: space.l,
  },
});
