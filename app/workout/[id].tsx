import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Empty, SectionBar, s } from '../../src/ui';
import { count, minutes, needsDumbbell, sectionSeconds, totalMinutes, workouts } from '../../src/data';

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const w = workouts.find((x) => x.id === id);
  if (!w) return <Empty title="Workout not found" body="Go back and pick another." />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 48 }}>
      <Text style={s.h1}>{w.name}</Text>
      <Text style={s.dim}>{count(w)} exercises in {w.sections.length} sections, about {totalMinutes(w)} min. Beginner friendly pace; skip or stop whenever you need.</Text>
      <SectionBar w={w} />
      <Empty title="Start workout" body="The guided timer is coming in Phase 3." />
      {w.sections.map((sec) => (
        <View key={sec.name} style={s.card}>
          <Text style={[s.name, { color: w.color }]}>{sec.name}</Text>
          <Text style={s.dim}>{sec.exercises.length} exercises, about {minutes(sectionSeconds(sec))} min</Text>
          {sec.exercises.map((e) => <Text key={e} style={s.name}>{e}{needsDumbbell(e) && <Text style={s.dim}>  Dumbbell</Text>}</Text>)}
        </View>
      ))}
    </ScrollView>
  );
}
