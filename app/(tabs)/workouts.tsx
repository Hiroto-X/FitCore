import { Text } from 'react-native';
import { Screen, WorkoutCard, s } from '../../src/ui';
import { workouts } from '../../src/data';

export default function Workouts() {
  return <Screen><Text style={s.h1}>Workouts</Text>{workouts.map((w) => <WorkoutCard key={w.id} w={w} />)}</Screen>;
}
