import { Text } from 'react-native';
import { Empty, Screen, s } from '../../src/ui';

export default function Library() {
  return <Screen><Text style={s.h1}>Library</Text><Empty title="Not built yet" body="Exercise details and demonstrations arrive in Phase 2." /></Screen>;
}
