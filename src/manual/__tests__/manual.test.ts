/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exerciseMap, workouts } from '../../data';
import {
  buildManualSessionSummary,
  createManualSession,
  getActiveManualEntry,
  getManualProgress,
  getManualTimerRemainingMs,
  getVisibleManualEntries,
  manualReducer,
} from '../index';

describe('createManualSession', () => {
  it('initializes entries from a workout with mode="manual" and default settings', () => {
    const core = workouts.find((w) => w.id === 'core');
    if (!core) throw new Error('Expected core workout');

    const now = 1_000_000;
    const state = createManualSession(core, exerciseMap, now);
    assert.equal(state.mode, 'manual');
    assert.equal(state.workoutId, 'core');
    assert.equal(state.status, 'running');
    assert.equal(state.startedAtMs, now);
    assert.equal(state.entries.length, 15);
    assert.equal(state.activeEntryId, state.entries[0].entryId);
    assert.equal(state.timer, null);
  });
});

describe('navigation & selection', () => {
  it('supports SELECT_ENTRY, NEXT_ENTRY, and PREVIOUS_ENTRY skipping removed items', () => {
    const core = workouts.find((w) => w.id === 'core')!;
    let state = createManualSession(core, exerciseMap, 0);
    const [e0, e1, e2] = state.entries;

    // PREVIOUS at start is a no-op.
    assert.equal(manualReducer(state, { type: 'PREVIOUS_ENTRY' }), state);

    state = manualReducer(state, { type: 'NEXT_ENTRY' });
    assert.equal(state.activeEntryId, e1.entryId);

    state = manualReducer(state, { type: 'SELECT_ENTRY', entryId: e2.entryId });
    assert.equal(state.activeEntryId, e2.entryId);

    state = manualReducer(state, { type: 'PREVIOUS_ENTRY' });
    assert.equal(state.activeEntryId, e1.entryId);

    // Removing e1 selects e2 and never allows re-selecting e1.
    state = manualReducer(state, { type: 'REMOVE_EXERCISE', entryId: e1.entryId, now: 100 });
    assert.equal(state.activeEntryId, e2.entryId);
    assert.equal(manualReducer(state, { type: 'SELECT_ENTRY', entryId: e1.entryId }), state);
    assert.equal(core.sections[0].items.length, 2); // Original workout untouched.

    // PREVIOUS from e2 jumps straight to e0.
    state = manualReducer(state, { type: 'PREVIOUS_ENTRY' });
    assert.equal(state.activeEntryId, e0.entryId);
  });
});

describe('editing sets, targets, and rest', () => {
  it('updates sets, reps/duration by type, and rest with bounds clamping', () => {
    const core = workouts.find((w) => w.id === 'core')!;
    let state = createManualSession(core, exerciseMap, 0);

    const timedEntry = state.entries.find((e) => e.exerciseType === 'time')!;
    const repEntry = state.entries.find((e) => e.exerciseType === 'repetition')!;

    state = manualReducer(state, { type: 'UPDATE_SETS', entryId: repEntry.entryId, sets: 3 });
    let updatedRep = state.entries.find((e) => e.entryId === repEntry.entryId)!;
    assert.equal(updatedRep.sets.length, 3);

    // Tick set 1 and set 3, then shrink sets to 2 -> keeps set 1, drops set 3.
    state = manualReducer(state, { type: 'TOGGLE_SET', entryId: repEntry.entryId, setIndex: 0, now: 10 });
    state = manualReducer(state, { type: 'TOGGLE_SET', entryId: repEntry.entryId, setIndex: 2, now: 20 });
    state = manualReducer(state, { type: 'UPDATE_SETS', entryId: repEntry.entryId, sets: 2 });
    updatedRep = state.entries.find((e) => e.entryId === repEntry.entryId)!;
    assert.equal(updatedRep.sets.length, 2);
    assert.equal(updatedRep.sets[0].completed, true);
    assert.equal(updatedRep.sets[1].completed, false);

    // Edit reps on repetition exercise.
    state = manualReducer(state, { type: 'UPDATE_TARGET', entryId: repEntry.entryId, value: 15 });
    assert.equal(state.entries.find((e) => e.entryId === repEntry.entryId)!.targetReps, 15);
    assert.equal(state.entries.find((e) => e.entryId === repEntry.entryId)!.targetSeconds, null);

    // Edit duration on timed exercise.
    state = manualReducer(state, { type: 'UPDATE_TARGET', entryId: timedEntry.entryId, value: 45 });
    assert.equal(state.entries.find((e) => e.entryId === timedEntry.entryId)!.targetSeconds, 45);
    assert.equal(state.entries.find((e) => e.entryId === timedEntry.entryId)!.targetReps, null);

    // Edit rest.
    state = manualReducer(state, { type: 'UPDATE_REST', entryId: timedEntry.entryId, restSeconds: 30 });
    assert.equal(state.entries.find((e) => e.entryId === timedEntry.entryId)!.restSeconds, 30);

    // Clamping.
    state = manualReducer(state, { type: 'UPDATE_SETS', entryId: timedEntry.entryId, sets: 0 });
    assert.equal(state.entries.find((e) => e.entryId === timedEntry.entryId)!.sets.length, 1);
    state = manualReducer(state, { type: 'UPDATE_REST', entryId: timedEntry.entryId, restSeconds: -10 });
    assert.equal(state.entries.find((e) => e.entryId === timedEntry.entryId)!.restSeconds, 0);
  });
});

describe('ADD_EXERCISE, REMOVE_EXERCISE, TOGGLE_SKIP, TOGGLE_SET', () => {
  it('adds an exercise from library, toggles skip/set mutually exclusively, and tracks removal', () => {
    const core = workouts.find((w) => w.id === 'core')!;
    let state = createManualSession(core, exerciseMap, 0);
    const initialCount = state.entries.length;

    state = manualReducer(state, {
      type: 'ADD_EXERCISE',
      exerciseId: 'squats',
      exerciseName: 'Squats',
      exerciseType: 'repetition',
      perSide: false,
      sets: 2,
      targetReps: 12,
      targetSeconds: null,
      restSeconds: 20,
    });
    assert.equal(state.entries.length, initialCount + 1);
    const added = getActiveManualEntry(state)!;
    assert.equal(added.exerciseId, 'squats');
    assert.equal(added.addedFromLibrary, true);
    assert.equal(added.sets.length, 2);

    // Tick set 0 -> skip should stay false.
    state = manualReducer(state, { type: 'TOGGLE_SET', entryId: added.entryId, setIndex: 0, now: 500 });
    assert.equal(getActiveManualEntry(state)!.sets[0].completed, true);

    // Skip clears ticked sets.
    state = manualReducer(state, { type: 'TOGGLE_SKIP', entryId: added.entryId });
    assert.equal(getActiveManualEntry(state)!.skipped, true);
    assert.equal(getActiveManualEntry(state)!.sets[0].completed, false);

    // Ticking a set clears skipped.
    state = manualReducer(state, { type: 'TOGGLE_SET', entryId: added.entryId, setIndex: 1, now: 800 });
    assert.equal(getActiveManualEntry(state)!.skipped, false);
    assert.equal(getActiveManualEntry(state)!.sets[1].completed, true);

    // Remove another exercise.
    const toRemove = state.entries[0];
    state = manualReducer(state, { type: 'REMOVE_EXERCISE', entryId: toRemove.entryId, now: 900 });
    assert.equal(getVisibleManualEntries(state).length, initialCount);
    assert.equal(state.entries[0].removed, true);
  });
});

describe('optional timers (never auto-advance)', () => {
  it('supports start, pause, resume, tick to done, and stop without advancing exercise', () => {
    const core = workouts.find((w) => w.id === 'core')!;
    let state = createManualSession(core, exerciseMap, 0);
    const first = state.entries[0]; // jumping-jacks (time, 30s, rest 15s)

    state = manualReducer(state, { type: 'START_TIMER', entryId: first.entryId, kind: 'exercise', now: 1_000 });
    assert.equal(state.timer?.status, 'running');
    assert.equal(state.timer?.endTimeMs, 31_000);
    assert.equal(getManualTimerRemainingMs(state, 11_000), 20_000);

    // Pause after 10s -> 20s remaining.
    state = manualReducer(state, { type: 'PAUSE_TIMER', now: 11_000 });
    assert.equal(state.timer?.status, 'paused');
    assert.equal(state.timer?.remainingMs, 20_000);
    assert.equal(getManualTimerRemainingMs(state, 99_000), 20_000);

    // Resume at 21_000 -> new endTimeMs is 41_000.
    state = manualReducer(state, { type: 'RESUME_TIMER', now: 21_000 });
    assert.equal(state.timer?.status, 'running');
    assert.equal(state.timer?.endTimeMs, 41_000);

    // Tick past end -> timer becomes 'done', activeEntryId unchanged, sets unchanged.
    state = manualReducer(state, { type: 'TICK_TIMER', now: 42_000 });
    assert.equal(state.timer?.status, 'done');
    assert.equal(getManualTimerRemainingMs(state, 42_000), 0);
    assert.equal(state.activeEntryId, first.entryId);
    assert.equal(state.entries[0].sets[0].completed, false);

    // Rest timer works and stops cleanly.
    state = manualReducer(state, { type: 'START_TIMER', entryId: first.entryId, kind: 'rest', now: 50_000 });
    assert.equal(state.timer?.kind, 'rest');
    assert.equal(state.timer?.durationMs, first.restSeconds * 1000);
    state = manualReducer(state, { type: 'STOP_TIMER' });
    assert.equal(state.timer, null);
  });
});

describe('FINISH and buildManualSessionSummary', () => {
  it('records mode, duration, sets done, completed/skipped/removed, and settings used', () => {
    const core = workouts.find((w) => w.id === 'core')!;
    let state = createManualSession(core, exerciseMap, 10_000);
    const e0 = state.entries[0];
    const e1 = state.entries[1];
    const e2 = state.entries[2];

    state = manualReducer(state, { type: 'UPDATE_SETS', entryId: e0.entryId, sets: 2 });
    state = manualReducer(state, { type: 'UPDATE_TARGET', entryId: e0.entryId, value: 45 });
    state = manualReducer(state, { type: 'TOGGLE_SET', entryId: e0.entryId, setIndex: 0, now: 20_000 });
    state = manualReducer(state, { type: 'TOGGLE_SET', entryId: e0.entryId, setIndex: 1, now: 30_000 });
    state = manualReducer(state, { type: 'TOGGLE_SKIP', entryId: e1.entryId });
    state = manualReducer(state, { type: 'REMOVE_EXERCISE', entryId: e2.entryId, now: 35_000 });
    state = manualReducer(state, { type: 'FINISH', now: 130_000 });

    assert.equal(state.status, 'finished');
    assert.equal(state.timer, null);
    // Actions after FINISH are ignored.
    assert.equal(manualReducer(state, { type: 'NEXT_ENTRY' }), state);

    const progress = getManualProgress(state);
    assert.equal(progress.setsCompleted, 2);

    const summary = buildManualSessionSummary(state);
    assert.equal(summary.mode, 'manual');
    assert.equal(summary.durationMs, 120_000);
    assert.equal(summary.setsCompleted, 2);
    assert.equal(summary.completed.length, 1);
    assert.equal(summary.skipped.length, 1);
    assert.equal(summary.removed.length, 1);
    assert.equal(summary.incomplete.length, 12);

    const e0Setting = summary.settingsUsed.find((x) => x.exerciseId === e0.exerciseId)!;
    assert.equal(e0Setting.sets, 2);
    assert.equal(e0Setting.completedSets, 2);
    assert.equal(e0Setting.targetSeconds, 45);
  });
});
