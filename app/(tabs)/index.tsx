import { Text, View } from 'react-native';
import { Empty, Screen, WorkoutCard, s } from '../../src/ui';
import { workouts } from '../../src/data';
import { space } from '../../src/theme';

export default function Home() {
  const now = new Date();
  const h = now.getHours();
  return (
    <Screen>
      <View style={{ gap: space.xs }}>
        <Text style={s.h1}>
          {h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}
        </Text>
        <Text style={s.dim}>{now.toDateString()}</Text>
      </View>

      <Empty
        title="No activity yet"
        body="Completed sessions will appear here once workout tracking is built."
      />

      <View>
        <Text style={[s.h2, { marginBottom: space.xs }]}>Workouts</Text>
        {workouts.map((w) => (
          <WorkoutCard key={w.id} w={w} />
        ))}
      </View>
    </Screen>
  );
}
