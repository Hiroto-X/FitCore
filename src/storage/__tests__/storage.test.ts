/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exerciseMap, workouts } from '../../data';
import { createWorkoutState, workoutReducer } from '../../engine';
import { createManualSession, manualReducer } from '../../manual';
import {
  addSessionOnce,
  buildStoredGuidedSession,
  buildStoredManualSession,
  computeStreaks,
  computeTotals,
  createEmptyStoreData,
  DEFAULT_SETTINGS,
  getMonthlyBuckets,
  getSessionsForDate,
  getWeeklyBuckets,
  mergeStoreData,
  parseStoreJson,
  serializeStoreData,
} from '../logic';
import { STORAGE_SCHEMA_VERSION, type StoredSessionRecord } from '../types';

function makeGuidedFinished(startedAtMs: number, finishEarly = false): StoredSessionRecord {
  const core = workouts.find((w) => w.id === 'core')!;
  let state = workoutReducer(createWorkoutState(core, exerciseMap), {
    type: 'START',
    now: startedAtMs,
  });
  state = workoutReducer(state, { type: 'TICK', now: startedAtMs + 30_000 });
  if (finishEarly) {
    state = workoutReducer(state, { type: 'FINISH_EARLY', now: startedAtMs + 60_000 });
  } else {
    state = workoutReducer(state, { type: 'SKIP', now: startedAtMs + 31_000 });
    state = workoutReducer(state, { type: 'FINISH_EARLY', now: startedAtMs + 120_000 });
  }
  return buildStoredGuidedSession(state);
}

function makeManualFinished(startedAtMs: number): StoredSessionRecord {
  const core = workouts.find((w) => w.id === 'core')!;
  let state = createManualSession(core, exerciseMap, startedAtMs);
  state = manualReducer(state, {
    type: 'TOGGLE_SET',
    entryId: state.entries[0].entryId,
    setIndex: 0,
    now: startedAtMs + 15_000,
  });
  state = manualReducer(state, { type: 'FINISH', now: startedAtMs + 180_000 });
  return buildStoredManualSession(state);
}

describe('saving and deduplication', () => {
  it('saves Guided and Manual sessions with snapshots and prevents duplicates', () => {
    const t1 = new Date(2026, 11, 24, 9, 0).getTime();
    const t2 = new Date(2026, 11, 24, 18, 0).getTime();
    const guided = makeGuidedFinished(t1, true);
    const manual = makeManualFinished(t2);

    assert.equal(guided.mode, 'guided');
    assert.equal(guided.status, 'early');
    assert.ok(guided.settingsSnapshot.length > 0);

    assert.equal(manual.mode, 'manual');
    assert.equal(manual.exercisesCompleted, 1);
    assert.equal(manual.setsCompleted, 1);
    assert.ok(manual.settingsSnapshot.length > 0);

    let list = addSessionOnce([], guided);
    assert.equal(list.length, 1);

    // Adding the same session again returns the exact same reference (no duplicate).
    const sameRef = addSessionOnce(list, guided);
    assert.equal(sameRef, list);
    assert.equal(sameRef.length, 1);

    // Adding a second distinct session sorts newest first.
    list = addSessionOnce(list, manual);
    assert.equal(list.length, 2);
    assert.equal(list[0].id, manual.id);
    assert.equal(list[1].id, guided.id);
  });
});

describe('date grouping and totals', () => {
  it('computes totals, daily filter, weekly buckets, and monthly buckets accurately', () => {
    const dec24 = new Date(2026, 11, 24, 10, 0);
    const dec21 = new Date(2026, 11, 21, 8, 0);
    const nov10 = new Date(2026, 10, 10, 12, 0);

    const s1 = makeGuidedFinished(dec24.getTime(), true); // 1m, 1 exercise
    const s2 = makeManualFinished(dec21.getTime()); // 3m, 1 exercise
    const s3 = makeManualFinished(nov10.getTime()); // 3m, 1 exercise
    const sessions = [s1, s2, s3];

    const totals = computeTotals(sessions);
    assert.equal(totals.workouts, 3);
    assert.equal(totals.minutes, 7);
    assert.equal(totals.exercises, 3);

    const todayOnly = getSessionsForDate(sessions, dec24);
    assert.equal(todayOnly.length, 1);
    assert.equal(todayOnly[0].id, s1.id);

    const weekly = getWeeklyBuckets(sessions, dec24, 1);
    assert.equal(weekly.length, 7);
    const mon = weekly.find((b) => b.key === '2026-12-21')!;
    const thu = weekly.find((b) => b.key === '2026-12-24')!;
    assert.equal(mon.sessions, 1);
    assert.equal(thu.sessions, 1);
    assert.equal(thu.isToday, true);

    const monthly = getMonthlyBuckets(sessions, dec24, 6);
    assert.equal(monthly.length, 6);
    const nov = monthly.find((b) => b.key === '2026-11')!;
    const dec = monthly.find((b) => b.key === '2026-12')!;
    assert.equal(nov.sessions, 1);
    assert.equal(dec.sessions, 2);
  });
});

describe('export, import, migration, and corrupt data safety', () => {
  it('round-trips JSON export and merges imports without duplicating sessions', () => {
    const t1 = new Date(2026, 11, 22, 10, 0).getTime();
    const t2 = new Date(2026, 11, 23, 10, 0).getTime();
    const s1 = makeGuidedFinished(t1, true);
    const s2 = makeManualFinished(t2);

    const existing = {
      ...createEmptyStoreData(),
      sessions: [s1],
      settings: { ...DEFAULT_SETTINGS, name: 'Alex' },
    };
    const incoming = {
      ...createEmptyStoreData(),
      sessions: [s1, s2],
      measurements: [{ id: 'm1', recordedAtMs: t2, weightKg: 70, heightCm: 175 }],
    };

    const raw = serializeStoreData(incoming);
    const parsed = parseStoreJson(raw);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.data.schemaVersion, STORAGE_SCHEMA_VERSION);
    assert.equal(parsed.migrated, false);

    const { merged, addedSessions, addedMeasurements } = mergeStoreData(existing, parsed.data);
    assert.equal(addedSessions, 1);
    assert.equal(addedMeasurements, 1);
    assert.equal(merged.sessions.length, 2);
    assert.equal(merged.measurements.length, 1);
  });

  it('rejects corrupt JSON, invalid sessions, and future schema versions safely', () => {
    const badJson = parseStoreJson('{not valid json');
    assert.equal(badJson.ok, false);
    assert.equal(badJson.rawBackup, '{not valid json');

    const missingSessions = parseStoreJson(JSON.stringify({ schemaVersion: 1 }));
    assert.equal(missingSessions.ok, false);

    const futureVersion = parseStoreJson(
      JSON.stringify({ schemaVersion: STORAGE_SCHEMA_VERSION + 5, sessions: [] }),
    );
    assert.equal(futureVersion.ok, false);

    const badSession = parseStoreJson(
      JSON.stringify({ schemaVersion: 1, sessions: [{ id: 'broken' }] }),
    );
    assert.equal(badSession.ok, false);
  });

  it('migrates old schema v0 objects and preserves defaults', () => {
    const oldRaw = JSON.stringify({
      sessions: [],
      settings: { name: 'Sam', soundEnabled: false },
    });
    const parsed = parseStoreJson(oldRaw);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.migrated, true);
    assert.equal(parsed.data.schemaVersion, STORAGE_SCHEMA_VERSION);
    assert.equal(parsed.data.settings.name, 'Sam');
    assert.equal(parsed.data.settings.soundEnabled, false);
    assert.equal(parsed.data.settings.measurementsEnabled, false);
  });
});

describe('computeStreaks', () => {
  it('calculates current and longest streaks accurately', () => {
    const today = new Date(2026, 11, 24, 12, 0);
    assert.deepEqual(computeStreaks([], today), { current: 0, longest: 0 });

    // 3-day run in early Dec, then 2-day run ending today.
    const sessions = [
      makeGuidedFinished(new Date(2026, 11, 1, 9, 0).getTime(), true),
      makeGuidedFinished(new Date(2026, 11, 2, 9, 0).getTime(), true),
      makeGuidedFinished(new Date(2026, 11, 3, 9, 0).getTime(), true),
      makeManualFinished(new Date(2026, 11, 23, 9, 0).getTime()),
      makeGuidedFinished(new Date(2026, 11, 24, 9, 0).getTime(), true),
      // Duplicate day should not double count.
      makeManualFinished(new Date(2026, 11, 24, 18, 0).getTime()),
    ];
    assert.deepEqual(computeStreaks(sessions, today), { current: 2, longest: 3 });

    // Yesterday keeps current streak alive; 2 days ago resets it to 0.
    const dec25 = new Date(2026, 11, 25, 12, 0);
    assert.deepEqual(computeStreaks(sessions, dec25), { current: 2, longest: 3 });

    const dec26 = new Date(2026, 11, 26, 12, 0);
    assert.deepEqual(computeStreaks(sessions, dec26), { current: 0, longest: 3 });
  });
});
