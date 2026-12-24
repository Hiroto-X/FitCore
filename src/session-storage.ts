import AsyncStorage from '@react-native-async-storage/async-storage';
import type { WorkoutEngineState } from './engine';

const ACTIVE_SESSION_KEY = 'fitcore.activeSession.v1';

function isValidSessionState(value: unknown): value is WorkoutEngineState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<WorkoutEngineState>;
  return (
    typeof candidate.workoutId === 'string' &&
    typeof candidate.workoutName === 'string' &&
    (candidate.status === 'running' || candidate.status === 'paused') &&
    Array.isArray(candidate.steps) &&
    typeof candidate.currentStepIndex === 'number' &&
    Array.isArray(candidate.completed) &&
    Array.isArray(candidate.skipped)
  );
}

export async function saveActiveSession(state: WorkoutEngineState): Promise<void> {
  try {
    if (state.status !== 'running' && state.status !== 'paused') {
      await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
      return;
    }
    await AsyncStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(state));
  } catch {
    // Storage failures should never crash an active workout.
  }
}

export async function loadActiveSession(): Promise<WorkoutEngineState | null> {
  try {
    const raw = await AsyncStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidSessionState(parsed)) {
      await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function clearActiveSession(): Promise<void> {
  try {
    await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
  } catch {
    // Ignore storage clear failures.
  }
}
