import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { c } from '../src/theme';

export default function Root() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.bg },
          headerTintColor: c.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: c.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="workout/[id]" options={{ headerShown: false }} />
        <Stack.Screen
          name="workout/play/[id]"
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="workout/manual/[id]"
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen name="history/[id]" options={{ headerShown: false }} />
        <Stack.Screen
          name="exercise/[id]"
          options={{
            headerShown: false,
            presentation: 'modal',
            contentStyle: { backgroundColor: c.scrim },
          }}
        />
      </Stack>
    </>
  );
}
