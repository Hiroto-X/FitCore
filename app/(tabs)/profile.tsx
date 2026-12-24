import { Text } from 'react-native';
import { Empty, Screen, s } from '../../src/ui';

export default function Profile() {
  return <Screen><Text style={s.h1}>Profile</Text><Empty title="Not built yet" body="Settings arrive with storage in a later phase." /></Screen>;
}
