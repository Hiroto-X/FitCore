import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Empty, SectionBar, s } from '../../src/ui';
import {
  count,
  getExercise,
  sectionSeconds,
  totalMinutes,
  workoutTotalSeconds,
  workouts,
} from '../../src/data';
import {
  equipmentLabel,
  exerciseRestSeconds,
  formatPrescription,
  formatRest,
  formatSecondsShort,
  typeLabel,
} from '../../src/exercise-utils';
import { c, space } from '../../src/theme';

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const w = workouts.find((x) => x.id === id);
  if (!w) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, padding: space.m }}>
        <Empty title="Workout not found" body="Go back and pick another." />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{ padding: space.m, gap: space.m, paddingBottom: 48 }}
    >
      <Text style={s.h1}>{w.name}</Text>
      <Text style={s.dim}>
        {count(w)} exercises in {w.sections.length} sections, about {totalMinutes(w)} min (
        {formatSecondsShort(workoutTotalSeconds(w))}). Calculated from each exercise&apos;s sets and rest.
      </Text>
      <SectionBar w={w} />
      <Empty title="Start workout" body="The guided timer is coming in Phase 3." />
      {w.sections.map((sec, sectionIndex) => {
        const isLastSection = sectionIndex === w.sections.length - 1;
        const secSeconds = sectionSeconds(sec, !isLastSection);
        return (
          <View key={sec.name} style={s.card}>
            <View style={{ gap: 2 }}>
              <Text style={[s.name, { color: w.color }]}>{sec.name}</Text>
              <Text style={s.dim}>
                {sec.items.length} exercises, about {formatSecondsShort(secSeconds)}
              </Text>
            </View>
            <View style={{ gap: space.s }}>
              {sec.items.map((item, itemIndex) => {
                const exercise = getExercise(item.exerciseId);
                if (!exercise) return null;
                const isFinalOverall = isLastSection && itemIndex === sec.items.length - 1;
                const rest = isFinalOverall ? 0 : exerciseRestSeconds(exercise, item);
                return (
                  <Pressable
                    key={`${sec.name}-${item.exerciseId}-${itemIndex}`}
                    accessibilityRole="button"
                    onPress={() => router.push(`/exercise/${exercise.id}`)}
                    style={({ pressed }) => [
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: space.s,
                        paddingVertical: space.s,
                        borderTopWidth: itemIndex === 0 ? 0 : 1,
                        borderTopColor: c.line,
                      },
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={s.body}>{exercise.name}</Text>
                      <View style={s.badgeRow}>
                        <Badge label={typeLabel(exercise.type)} color={w.color} />
                        <Badge label={formatPrescription(exercise, item)} />
                        {!isFinalOverall ? <Badge label={formatRest(rest)} /> : null}
                        {exercise.equipment !== 'none' ? (
                          <Badge label={equipmentLabel(exercise.equipment)} />
                        ) : null}
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={c.dim} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}
