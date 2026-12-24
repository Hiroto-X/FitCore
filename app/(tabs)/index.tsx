import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Empty, Screen, WorkoutCard, s } from '../../src/ui';
import { workouts } from '../../src/data';
import { c } from '../../src/theme';

export default function Home() {
  const now = new Date();
  const h = now.getHours();
  return (
    <Screen>
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Text style={s.h1}>{h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}</Text>
          <Text style={s.dim}>{now.toDateString()}</Text>
        </View>
        <Ionicons name="person-circle" size={44} color={c.main} />
      </View>
      <Empty title="No activity yet" body="Today's workouts and your week will show here once session tracking is built." />
      {workouts.map((w) => <WorkoutCard key={w.id} w={w} />)}
    </Screen>
  );
}
