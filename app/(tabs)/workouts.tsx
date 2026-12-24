import { Text, View } from 'react-native';
import { Screen, WorkoutCard, s } from '../../src/ui';
import { workouts } from '../../src/data';
import { space } from '../../src/theme';

export default function Workouts() {
  return (
    <Screen>
      <View style={{ gap: space.xs }}>
        <Text style={s.h1}>Workouts</Text>
        <Text style={s.dim}>Choose a routine to preview its sections and exercises.</Text>
      </View>
      <View>
        {workouts.map((w) => (
          <WorkoutCard key={w.id} w={w} />
        ))}
      </View>
    </Screen>
  );
}
