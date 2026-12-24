import { Text, View } from 'react-native';
import { Empty, Screen, s } from '../../src/ui';
import { space } from '../../src/theme';

export default function Progress() {
  return (
    <Screen>
      <View style={{ gap: space.xs }}>
        <Text style={s.h1}>Progress</Text>
        <Text style={s.dim}>Session history and summaries.</Text>
      </View>
      <Empty
        title="Not built yet"
        body="History and session summaries arrive in Phase 4."
      />
    </Screen>
  );
}
