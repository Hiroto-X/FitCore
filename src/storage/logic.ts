import { toDateKey } from '../date-utils';
import { getElapsedActiveMs, type WorkoutEngineState } from '../engine';
import { buildManualSessionSummary, type ManualSessionState } from '../manual';
import {
  STORAGE_SCHEMA_VERSION,
  type AvatarId,
  type FitCoreStoreData,
  type LoadStoreResult,
  type MeasurementEntry,
  type MonthlyBarBucket,
  type ProgressTotals,
  type SessionExerciseSnapshot,
  type StoredSessionRecord,
  type UserSettings,
  type WeeklyBarBucket,
} from './types';

export const DEFAULT_SETTINGS: UserSettings = {
  name: '',
  avatar: 'barbell',
  soundEnabled: true,
  vibrationEnabled: true,
  showDemos: true,
  defaultRestSeconds: 20,
  defaultTimerSeconds: 30,
  measurementsEnabled: false,
};

const VALID_AVATARS: readonly AvatarId[] = ['barbell', 'walk', 'flame', 'leaf', 'star', 'person'];
const VALID_CATEGORIES = new Set(['lower', 'chest', 'back', 'core']);
const VALID_MODES = new Set(['guided', 'manual']);
const VALID_STATUSES = new Set(['completed', 'early']);

export function createEmptyStoreData(): FitCoreStoreData {
  return {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    sessions: [],
    settings: { ...DEFAULT_SETTINGS },
    measurements: [],
  };
}

export function makeSessionId(mode: 'guided' | 'manual', workoutId: string, startedAtMs: number): string {
  return `${mode}:${workoutId}:${startedAtMs}`;
}

export function buildStoredGuidedSession(
  state: WorkoutEngineState,
  restOverrideSeconds?: number | null,
): StoredSessionRecord {
  const startedAtMs = state.startedAtMs ?? state.endedAtMs ?? Date.now();
  const endedAtMs = state.endedAtMs ?? Date.now();
  const durationMs = getElapsedActiveMs(state, endedAtMs);

  const completedStepKeys = new Set(state.completed.map((r) => r.stepKey));
  const skippedStepKeys = new Set(state.skipped.map((r) => r.stepKey));

  const settingsSnapshot: SessionExerciseSnapshot[] = state.steps
    .filter((s) => s.kind === 'exercise')
    .map((step) => {
      const done = completedStepKeys.has(step.stepKey);
      const skipped = skippedStepKeys.has(step.stepKey);
      return {
        exerciseId: step.exerciseId,
        exerciseName: step.exerciseName,
        exerciseType: step.exerciseType,
        sectionName: step.sectionName,
        sets: step.totalSets,
        completedSets: done ? 1 : 0,
        targetReps: step.targetReps,
        targetSeconds: step.durationSeconds,
        restSeconds: 0,
        perSide: step.perSide,
        skipped,
        removed: false,
      };
    });

  return {
    id: makeSessionId('guided', state.workoutId, startedAtMs),
    mode: 'guided',
    workoutId: state.workoutId,
    workoutName: state.workoutName,
    status: state.endReason === 'early' ? 'early' : 'completed',
    startedAtMs,
    endedAtMs,
    durationMs,
    exercisesCompleted: state.completed.length,
    exercisesSkipped: state.skipped.length,
    exercisesRemoved: 0,
    setsCompleted: state.completed.length,
    totalExercises: settingsSnapshot.length,
    settingsSnapshot,
    restOverrideSeconds: restOverrideSeconds ?? null,
  };
}

export function buildStoredManualSession(
  state: ManualSessionState,
): StoredSessionRecord {
  const summary = buildManualSessionSummary(state);
  const settingsSnapshot: SessionExerciseSnapshot[] = summary.settingsUsed.map((s) => ({
    exerciseId: s.exerciseId,
    exerciseName: s.exerciseName,
    exerciseType: s.exerciseType,
    sectionName: s.sectionName,
    sets: s.sets,
    completedSets: s.completedSets,
    targetReps: s.targetReps,
    targetSeconds: s.targetSeconds,
    restSeconds: s.restSeconds,
    perSide: s.perSide,
    skipped: s.skipped,
    removed: s.removed,
    addedFromLibrary: s.addedFromLibrary,
  }));

  return {
    id: makeSessionId('manual', state.workoutId, summary.startedAtMs),
    mode: 'manual',
    workoutId: state.workoutId,
    workoutName: state.workoutName,
    status: 'completed',
    startedAtMs: summary.startedAtMs,
    endedAtMs: summary.endedAtMs,
    durationMs: summary.durationMs,
    exercisesCompleted: summary.completed.length,
    exercisesSkipped: summary.skipped.length,
    exercisesRemoved: summary.removed.length,
    setsCompleted: summary.setsCompleted,
    totalExercises: summary.completed.length + summary.skipped.length + summary.incomplete.length,
    settingsSnapshot,
  };
}

/**
 * Adds a session only if its ID is not already present.
 * Returns the same array reference if it was a duplicate.
 */
export function addSessionOnce(
  sessions: readonly StoredSessionRecord[],
  record: StoredSessionRecord,
): StoredSessionRecord[] {
  if (sessions.some((s) => s.id === record.id)) {
    return sessions as StoredSessionRecord[];
  }
  const next = [...sessions, record];
  next.sort((a, b) => b.endedAtMs - a.endedAtMs);
  return next;
}

function sanitizeSettings(raw: unknown): UserSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const s = raw as Partial<UserSettings>;
  const avatar = VALID_AVATARS.includes(s.avatar as AvatarId)
    ? (s.avatar as AvatarId)
    : DEFAULT_SETTINGS.avatar;
  return {
    name: typeof s.name === 'string' ? s.name.slice(0, 48) : DEFAULT_SETTINGS.name,
    avatar,
    soundEnabled: typeof s.soundEnabled === 'boolean' ? s.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
    vibrationEnabled:
      typeof s.vibrationEnabled === 'boolean' ? s.vibrationEnabled : DEFAULT_SETTINGS.vibrationEnabled,
    showDemos: typeof s.showDemos === 'boolean' ? s.showDemos : DEFAULT_SETTINGS.showDemos,
    defaultRestSeconds:
      typeof s.defaultRestSeconds === 'number' && Number.isFinite(s.defaultRestSeconds)
        ? Math.max(0, Math.min(300, Math.round(s.defaultRestSeconds)))
        : DEFAULT_SETTINGS.defaultRestSeconds,
    defaultTimerSeconds:
      typeof s.defaultTimerSeconds === 'number' && Number.isFinite(s.defaultTimerSeconds)
        ? Math.max(5, Math.min(600, Math.round(s.defaultTimerSeconds)))
        : DEFAULT_SETTINGS.defaultTimerSeconds,
    measurementsEnabled:
      typeof s.measurementsEnabled === 'boolean'
        ? s.measurementsEnabled
        : DEFAULT_SETTINGS.measurementsEnabled,
  };
}

function isValidSessionRecord(value: unknown): value is StoredSessionRecord {
  if (!value || typeof value !== 'object') return false;
  const r = value as Partial<StoredSessionRecord>;
  return (
    typeof r.id === 'string' &&
    r.id.length > 0 &&
    VALID_MODES.has(r.mode as string) &&
    VALID_CATEGORIES.has(r.workoutId as string) &&
    typeof r.workoutName === 'string' &&
    VALID_STATUSES.has(r.status as string) &&
    typeof r.startedAtMs === 'number' &&
    Number.isFinite(r.startedAtMs) &&
    typeof r.endedAtMs === 'number' &&
    Number.isFinite(r.endedAtMs) &&
    typeof r.durationMs === 'number' &&
    Number.isFinite(r.durationMs) &&
    typeof r.exercisesCompleted === 'number' &&
    typeof r.exercisesSkipped === 'number' &&
    typeof r.exercisesRemoved === 'number' &&
    typeof r.setsCompleted === 'number' &&
    typeof r.totalExercises === 'number' &&
    Array.isArray(r.settingsSnapshot)
  );
}

function isValidMeasurement(value: unknown): value is MeasurementEntry {
  if (!value || typeof value !== 'object') return false;
  const m = value as Partial<MeasurementEntry>;
  return (
    typeof m.id === 'string' &&
    m.id.length > 0 &&
    typeof m.recordedAtMs === 'number' &&
    Number.isFinite(m.recordedAtMs) &&
    (m.weightKg === undefined || m.weightKg === null || (typeof m.weightKg === 'number' && Number.isFinite(m.weightKg) && m.weightKg > 0)) &&
    (m.heightCm === undefined || m.heightCm === null || (typeof m.heightCm === 'number' && Number.isFinite(m.heightCm) && m.heightCm > 0))
  );
}

/**
 * Validates and migrates raw JSON string into FitCoreStoreData.
 * Never throws and never silently accepts corrupt data.
 */
export function parseStoreJson(raw: string): LoadStoreResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      error: 'Saved data could not be parsed as valid JSON.',
      rawBackup: raw,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'Saved data is not a valid FitCore backup object.',
      rawBackup: raw,
    };
  }

  const obj = parsed as Record<string, unknown>;
  const rawVersion = typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 0;

  if (rawVersion > STORAGE_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Saved data uses a newer schema version (v${rawVersion}).`,
      rawBackup: raw,
    };
  }

  if (!Array.isArray(obj.sessions)) {
    return {
      ok: false,
      error: 'Saved data is missing a valid sessions list.',
      rawBackup: raw,
    };
  }

  const deduped = new Map<string, StoredSessionRecord>();
  for (const item of obj.sessions) {
    if (!isValidSessionRecord(item)) {
      return {
        ok: false,
        error: 'One or more workout sessions in this data are invalid.',
        rawBackup: raw,
      };
    }
    if (!deduped.has(item.id)) {
      deduped.set(item.id, item);
    }
  }

  const measurements: MeasurementEntry[] = [];
  if (obj.measurements !== undefined) {
    if (!Array.isArray(obj.measurements)) {
      return {
        ok: false,
        error: 'Measurements list in this data is invalid.',
        rawBackup: raw,
      };
    }
    const mIds = new Set<string>();
    for (const item of obj.measurements) {
      if (!isValidMeasurement(item)) {
        return {
          ok: false,
          error: 'One or more measurement entries in this data are invalid.',
          rawBackup: raw,
        };
      }
      if (!mIds.has(item.id)) {
        mIds.add(item.id);
        measurements.push(item);
      }
    }
  }

  const sessions = [...deduped.values()].sort((a, b) => b.endedAtMs - a.endedAtMs);
  measurements.sort((a, b) => b.recordedAtMs - a.recordedAtMs);

  return {
    ok: true,
    migrated: rawVersion < STORAGE_SCHEMA_VERSION,
    data: {
      schemaVersion: STORAGE_SCHEMA_VERSION,
      sessions,
      settings: sanitizeSettings(obj.settings),
      measurements,
    },
  };
}

export function serializeStoreData(data: FitCoreStoreData): string {
  return JSON.stringify(
    {
      ...data,
      schemaVersion: STORAGE_SCHEMA_VERSION,
    },
    null,
    2,
  );
}

/** Merges imported data into existing data without duplicating sessions or measurements. */
export function mergeStoreData(
  existing: FitCoreStoreData,
  incoming: FitCoreStoreData,
): { merged: FitCoreStoreData; addedSessions: number; addedMeasurements: number } {
  let sessions = [...existing.sessions];
  let addedSessions = 0;
  for (const s of incoming.sessions) {
    const next = addSessionOnce(sessions, s);
    if (next !== sessions) {
      sessions = next;
      addedSessions++;
    }
  }

  const existingMIds = new Set(existing.measurements.map((m) => m.id));
  const measurements = [...existing.measurements];
  let addedMeasurements = 0;
  for (const m of incoming.measurements) {
    if (!existingMIds.has(m.id)) {
      existingMIds.add(m.id);
      measurements.push(m);
      addedMeasurements++;
    }
  }
  measurements.sort((a, b) => b.recordedAtMs - a.recordedAtMs);

  return {
    merged: {
      schemaVersion: STORAGE_SCHEMA_VERSION,
      sessions,
      settings: sanitizeSettings(incoming.settings),
      measurements,
    },
    addedSessions,
    addedMeasurements,
  };
}

export function computeTotals(sessions: readonly StoredSessionRecord[]): ProgressTotals {
  let totalMs = 0;
  let exercises = 0;
  for (const s of sessions) {
    totalMs += Math.max(0, s.durationMs);
    exercises += Math.max(0, s.exercisesCompleted);
  }
  return {
    workouts: sessions.length,
    minutes: Math.round(totalMs / 60_000),
    exercises,
  };
}

export function getSessionsForDate(
  sessions: readonly StoredSessionRecord[],
  date: Date,
): StoredSessionRecord[] {
  const key = toDateKey(date);
  return sessions.filter((s) => toDateKey(new Date(s.endedAtMs)) === key);
}

export function groupSessionsByDateKey(
  sessions: readonly StoredSessionRecord[],
): Map<string, StoredSessionRecord[]> {
  const map = new Map<string, StoredSessionRecord[]>();
  for (const s of sessions) {
    const key = toDateKey(new Date(s.endedAtMs));
    const bucket = map.get(key);
    if (bucket) bucket.push(s);
    else map.set(key, [s]);
  }
  return map;
}

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

export function getWeeklyBuckets(
  sessions: readonly StoredSessionRecord[],
  reference: Date = new Date(),
  weekStartsOn: 0 | 1 = 1,
): WeeklyBarBucket[] {
  const start = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  const offset = (start.getDay() - weekStartsOn + 7) % 7;
  start.setDate(start.getDate() - offset);

  const grouped = groupSessionsByDateKey(sessions);
  const todayKey = toDateKey(reference);
  const result: WeeklyBarBucket[] = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = toDateKey(d);
    const daySessions = grouped.get(key) ?? [];
    let ms = 0;
    let exercises = 0;
    for (const s of daySessions) {
      ms += s.durationMs;
      exercises += s.exercisesCompleted;
    }
    result.push({
      key,
      label: DAY_LETTERS[d.getDay()],
      sessions: daySessions.length,
      minutes: Math.round(ms / 60_000),
      exercises,
      isToday: key === todayKey,
    });
  }
  return result;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export function getMonthlyBuckets(
  sessions: readonly StoredSessionRecord[],
  reference: Date = new Date(),
  monthsCount = 6,
): MonthlyBarBucket[] {
  const buckets: MonthlyBarBucket[] = [];
  const byMonth = new Map<string, MonthlyBarBucket>();

  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(reference.getFullYear(), reference.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const bucket: MonthlyBarBucket = {
      key,
      label: MONTH_SHORT[d.getMonth()],
      sessions: 0,
      minutes: 0,
      exercises: 0,
    };
    buckets.push(bucket);
    byMonth.set(key, bucket);
  }

  for (const s of sessions) {
    const d = new Date(s.endedAtMs);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const bucket = byMonth.get(key);
    if (!bucket) continue;
    bucket.sessions++;
    bucket.minutes += Math.round(s.durationMs / 60_000);
    bucket.exercises += s.exercisesCompleted;
  }

  return buckets;
}

export interface StreakStats {
  current: number;
  longest: number;
}

function parseDateKeyLocal(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function diffDaysLocal(a: Date, b: Date): number {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86_400_000);
}

export function computeStreaks(
  sessions: readonly StoredSessionRecord[],
  reference: Date = new Date(),
): StreakStats {
  if (sessions.length === 0) return { current: 0, longest: 0 };

  const uniqueKeys = [...new Set(sessions.map((s) => toDateKey(new Date(s.endedAtMs))))].sort();
  const dates = uniqueKeys.map(parseDateKeyLocal);

  let longest = 1;
  let run = 1;
  for (let i = 1; i < dates.length; i++) {
    if (diffDaysLocal(dates[i - 1], dates[i]) === 1) {
      run++;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  const today = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  const lastDate = dates[dates.length - 1];
  const gapFromToday = diffDaysLocal(lastDate, today);

  if (gapFromToday > 1) {
    return { current: 0, longest };
  }

  let current = 1;
  for (let i = dates.length - 1; i > 0; i--) {
    if (diffDaysLocal(dates[i - 1], dates[i]) === 1) {
      current++;
    } else {
      break;
    }
  }

  return { current, longest };
}
