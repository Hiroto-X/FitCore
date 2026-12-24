import AsyncStorage from '@react-native-async-storage/async-storage';
import type { WorkoutEngineState } from './engine';
import type { ManualSessionState } from './manual';

const ACTIVE_SESSION_KEY = 'fitcore.activeSession.v1';

export type StoredActiveSession =
  | { mode: 'guided'; state: WorkoutEngineState }
  | { mode: 'manual'; state: ManualSessionState };

function isValidGuidedState(value: unknown): value is WorkoutEngineState {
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

function isValidManualState(value: unknown): value is ManualSessionState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ManualSessionState>;
  return (
    candidate.mode === 'manual' &&
    typeof candidate.workoutId === 'string' &&
    typeof candidate.workoutName === 'string' &&
    candidate.status === 'running' &&
    Array.isArray(candidate.entries) &&
    typeof candidate.startedAtMs === 'number'
  );
}

export async function saveActiveGuidedSession(state: WorkoutEngineState): Promise<void> {
  try {
    if (state.status !== 'running' && state.status !== 'paused') {
      await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
      return;
    }
    const payload: StoredActiveSession = { mode: 'guided', state };
    await AsyncStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(payload));
  } catch {
    // Storage failures should never crash an active workout.
  }
}

export async function saveActiveManualSession(state: ManualSessionState): Promise<void> {
  try {
    if (state.status !== 'running') {
      await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
      return;
    }
    const payload: StoredActiveSession = { mode: 'manual', state };
    await AsyncStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(payload));
  } catch {
    // Storage failures should never crash an active workout.
  }
}

export async function loadAnyActiveSession(): Promise<StoredActiveSession | null> {
  try {
    const raw = await AsyncStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);

    if (parsed && typeof parsed === 'object' && 'mode' in parsed && 'state' in parsed) {
      const wrapped = parsed as { mode?: unknown; state?: unknown };
      if (wrapped.mode === 'guided' && isValidGuidedState(wrapped.state)) {
        return { mode: 'guided', state: wrapped.state };
      }
      if (wrapped.mode === 'manual' && isValidManualState(wrapped.state)) {
        return { mode: 'manual', state: wrapped.state };
      }
    }

    // Backward compatibility with Phase 3B unwrapped guided session records.
    if (isValidGuidedState(parsed)) {
      return { mode: 'guided', state: parsed };
    }

    await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
    return null;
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
