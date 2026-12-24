import AsyncStorage from '@react-native-async-storage/async-storage';
import type { WorkoutEngineState } from '../engine';
import type { ManualSessionState } from '../manual';
import {
  addSessionOnce,
  buildStoredGuidedSession,
  buildStoredManualSession,
  createEmptyStoreData,
  DEFAULT_SETTINGS,
  mergeStoreData,
  parseStoreJson,
  serializeStoreData,
} from './logic';
export { DEFAULT_SETTINGS };
import type {
  FitCoreStoreData,
  LoadStoreResult,
  MeasurementEntry,
  StoredSessionRecord,
  UserSettings,
} from './types';

const STORE_KEY = 'fitcore.store.v1';
const ACTIVE_SESSION_KEY = 'fitcore.activeSession.v1';

export type StoredActiveSession =
  | { mode: 'guided'; state: WorkoutEngineState }
  | { mode: 'manual'; state: ManualSessionState };

// --- Main versioned store (history, settings, optional measurements) ---

export async function loadStore(): Promise<LoadStoreResult> {
  try {
    const raw = await AsyncStorage.getItem(STORE_KEY);
    if (!raw) {
      return { ok: true, data: createEmptyStoreData(), migrated: false };
    }
    return parseStoreJson(raw);
  } catch {
    return {
      ok: false,
      error: 'Unable to read saved data from device storage.',
      rawBackup: null,
    };
  }
}

async function persistStore(data: FitCoreStoreData): Promise<void> {
  await AsyncStorage.setItem(STORE_KEY, serializeStoreData(data));
}

/** Saves a finished/ended-early session exactly once. Refuses to overwrite corrupt storage. */
export async function recordSessionOnce(
  record: StoredSessionRecord,
): Promise<{ saved: boolean; error?: string }> {
  const loaded = await loadStore();
  if (!loaded.ok) {
    return { saved: false, error: loaded.error };
  }
  const nextSessions = addSessionOnce(loaded.data.sessions, record);
  if (nextSessions === loaded.data.sessions) {
    return { saved: true };
  }
  await persistStore({ ...loaded.data, sessions: nextSessions });
  return { saved: true };
}

export async function recordGuidedSession(
  state: WorkoutEngineState,
  restOverrideSeconds?: number | null,
): Promise<{ saved: boolean; error?: string }> {
  return recordSessionOnce(buildStoredGuidedSession(state, restOverrideSeconds));
}

export async function recordManualSession(
  state: ManualSessionState,
): Promise<{ saved: boolean; error?: string }> {
  return recordSessionOnce(buildStoredManualSession(state));
}

export async function saveSettings(
  settings: UserSettings,
): Promise<{ saved: boolean; error?: string }> {
  const loaded = await loadStore();
  if (!loaded.ok) return { saved: false, error: loaded.error };
  await persistStore({ ...loaded.data, settings });
  return { saved: true };
}

export async function addMeasurement(
  entry: MeasurementEntry,
): Promise<{ saved: boolean; error?: string }> {
  const loaded = await loadStore();
  if (!loaded.ok) return { saved: false, error: loaded.error };
  const measurements = [entry, ...loaded.data.measurements].sort(
    (a, b) => b.recordedAtMs - a.recordedAtMs,
  );
  await persistStore({ ...loaded.data, measurements });
  return { saved: true };
}

export async function deleteMeasurement(
  id: string,
): Promise<{ saved: boolean; error?: string }> {
  const loaded = await loadStore();
  if (!loaded.ok) return { saved: false, error: loaded.error };
  const measurements = loaded.data.measurements.filter((m) => m.id !== id);
  await persistStore({ ...loaded.data, measurements });
  return { saved: true };
}

export async function exportStoreAsJson(): Promise<string> {
  const loaded = await loadStore();
  if (!loaded.ok) {
    return loaded.rawBackup ?? serializeStoreData(createEmptyStoreData());
  }
  return serializeStoreData(loaded.data);
}

export async function importStoreFromJson(
  rawJson: string,
): Promise<
  | { ok: true; addedSessions: number; addedMeasurements: number }
  | { ok: false; error: string }
> {
  const parsed = parseStoreJson(rawJson);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }
  const loaded = await loadStore();
  const base = loaded.ok ? loaded.data : createEmptyStoreData();
  if (!loaded.ok) {
    return {
      ok: false,
      error: 'Existing saved data is corrupted. Export or reset it explicitly before importing.',
    };
  }
  const { merged, addedSessions, addedMeasurements } = mergeStoreData(base, parsed.data);
  await persistStore(merged);
  return { ok: true, addedSessions, addedMeasurements };
}

export async function resetAllData(): Promise<void> {
  await AsyncStorage.removeItem(STORE_KEY);
  await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
}

// --- Single active in-progress session (Guided OR Manual) ---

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
    // Ignore transient storage errors during active workout.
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
    // Ignore transient storage errors during active workout.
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
    // Ignore clear failures.
  }
}
