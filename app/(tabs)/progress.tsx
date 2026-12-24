import { Text } from 'react-native';
import { Empty, Screen, s } from '../../src/ui';

export default function Progress() {
  return <Screen><Text style={s.h1}>Progress</Text><Empty title="Not built yet" body="History and charts arrive in Phase 4." /></Screen>;
}
