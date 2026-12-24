/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exerciseMap, workouts } from '../../data';
import { workoutSeconds } from '../../exercise-utils';
import type { Exercise, Workout } from '../../types';
import {
  buildSessionSnapshot,
  buildWorkoutPlan,
  createWorkoutState,
  getCurrentStep,
  getElapsedActiveMs,
  getPlannedTotalSeconds,
  getRemainingMs,
  getWorkoutProgress,
  workoutReducer,
} from '../index';

function makeFixture() {
  const repSingle: Exercise = {
    id: 'test-rep',
    name: 'Test Squats',
    categories: ['lower'],
    type: 'repetition',
    equipment: 'none',
    difficulty: 'beginner',
    muscles: ['Quads'],
    primaryMuscles: ['quadriceps'],
    secondaryMuscles: [],
    perSide: false,
    defaultReps: 10,
    secondsPerRep: 2,
    defaultRestSeconds: 15,
    instructions: ['Squat'],
    breathing: 'Inhale down, exhale up',
    commonMistakes: ['Rounding back'],
    safetyNotes: ['Keep heels flat'],
    easierModification: 'Chair squat',
  };

  const repPerSide: Exercise = {
    id: 'test-rep-side',
    name: 'Test Lunges',
    categories: ['lower'],
    type: 'repetition',
    equipment: 'none',
    difficulty: 'beginner',
    muscles: ['Glutes'],
    primaryMuscles: ['gluteal'],
    secondaryMuscles: [],
    perSide: true,
    defaultReps: 6,
    secondsPerRep: 2.5,
    defaultRestSeconds: 10,
    instructions: ['Lunge'],
    breathing: 'Steady',
    commonMistakes: ['Narrow stance'],
    safetyNotes: ['Stop on pain'],
    easierModification: 'Shorter step',
  };

  const timedSingle: Exercise = {
    id: 'test-time',
    name: 'Test Plank',
    categories: ['core'],
    type: 'time',
    equipment: 'none',
    difficulty: 'beginner',
    muscles: ['Core'],
    primaryMuscles: ['abs'],
    secondaryMuscles: [],
    perSide: false,
    defaultSeconds: 30,
    defaultRestSeconds: 20,
    instructions: ['Hold'],
    breathing: 'Steady',
    commonMistakes: ['Sagging hips'],
    safetyNotes: ['Stop on ache'],
    easierModification: 'Knee plank',
  };

  const stretchPerSide: Exercise = {
    id: 'test-stretch-side',
    name: 'Test Quad Stretch',
    categories: ['lower'],
    type: 'stretch',
    equipment: 'wall',
    difficulty: 'beginner',
    muscles: ['Quads'],
    primaryMuscles: ['quadriceps'],
    secondaryMuscles: [],
    perSide: true,
    defaultSeconds: 25,
    defaultRestSeconds: 10,
    instructions: ['Stretch both sides'],
    breathing: 'Deep',
    commonMistakes: ['Arching back'],
    safetyNotes: ['Gentle pull'],
    easierModification: 'Use towel',
  };

  const map: Record<string, Exercise> = {
    [repSingle.id]: repSingle,
    [repPerSide.id]: repPerSide,
    [timedSingle.id]: timedSingle,
    [stretchPerSide.id]: stretchPerSide,
  };

  const workout: Workout = {
    id: 'lower',
    name: 'Test Workout',
    icon: 'walk',
    sections: [
      {
        name: 'Warm-up',
        items: [{ exerciseId: timedSingle.id }],
      },
      {
        name: 'Main workout',
        items: [
          { exerciseId: repSingle.id, sets: 2 },
          { exerciseId: repPerSide.id },
        ],
      },
      {
        name: 'Cool-down',
        items: [{ exerciseId: stretchPerSide.id }],
      },
    ],
  };

  return { map, workout, repSingle, repPerSide, timedSingle, stretchPerSide };
}

describe('buildWorkoutPlan', () => {
  it('expands sections, sets, perSide sides, and rest without trailing rest', () => {
    const { workout, map } = makeFixture();
    const steps = buildWorkoutPlan(workout, map);

    const summary = steps.map((s) =>
      s.kind === 'rest'
        ? `rest:${s.durationSeconds}`
        : `${s.sectionName}:${s.exerciseId}:s${s.setNumber}/${s.totalSets}:${s.side ?? 'both'}`,
    );

    assert.deepEqual(summary, [
      'Warm-up:test-time:s1/1:both',
      'rest:20',
      'Main workout:test-rep:s1/2:both',
      'rest:15',
      'Main workout:test-rep:s2/2:both',
      'rest:15',
      'Main workout:test-rep-side:s1/1:left',
      'Main workout:test-rep-side:s1/1:right',
      'rest:10',
      'Cool-down:test-stretch-side:s1/1:left',
      'Cool-down:test-stretch-side:s1/1:right',
    ]);

    assert.equal(getPlannedTotalSeconds(steps), workoutSeconds(workout, map));
  });

  it('matches workoutSeconds exactly for every real workout in src/data.ts', () => {
    for (const workout of workouts) {
      const steps = buildWorkoutPlan(workout, exerciseMap);
      assert.equal(
        getPlannedTotalSeconds(steps),
        workoutSeconds(workout, exerciseMap),
        `Mismatch for workout ${workout.id}`,
      );
    }
  });
});

describe('START and idle guards', () => {
  it('starts a timed step with an endTimeMs timestamp', () => {
    const { workout, map } = makeFixture();
    const initial = createWorkoutState(workout, map);
    assert.equal(initial.status, 'idle');
    assert.equal(initial.endTimeMs, null);

    const t0 = 1_000_000;
    const running = workoutReducer(initial, { type: 'START', now: t0 });
    assert.equal(running.status, 'running');
    assert.equal(running.startedAtMs, t0);
    assert.equal(running.currentStepIndex, 0);
    assert.equal(running.endTimeMs, t0 + 30_000);
    assert.equal(running.remainingMs, null);

    // Repeating START is a no-op.
    assert.equal(workoutReducer(running, { type: 'START', now: t0 + 5_000 }), running);
  });

  it('starts a repetition step with no countdown timer', () => {
    const { map, repSingle } = makeFixture();
    const workout: Workout = {
      id: 'lower',
      name: 'Reps Only',
      icon: 'walk',
      sections: [{ name: 'Main workout', items: [{ exerciseId: repSingle.id }] }],
    };

    const started = workoutReducer(createWorkoutState(workout, map), { type: 'START', now: 5000 });
    assert.equal(started.status, 'running');
    assert.equal(started.endTimeMs, null);
    assert.equal(getRemainingMs(started, 999_999), null);
  });

  it('immediately finishes an empty workout on START', () => {
    const empty: Workout = {
      id: 'core',
      name: 'Empty',
      icon: 'flame',
      sections: [],
    };
    const started = workoutReducer(createWorkoutState(empty, {}), { type: 'START', now: 1000 });
    assert.equal(started.status, 'finished');
    assert.equal(started.endReason, 'completed');
    assert.equal(started.endedAtMs, 1000);
  });
});

describe('TICK, timed/stretch countdowns, and COMPLETE_REPS', () => {
  it('waits until endTimeMs, completes timed exercise, and enters rest without recording rest', () => {
    const { workout, map } = makeFixture();
    const t0 = 10_000;
    let state = workoutReducer(createWorkoutState(workout, map), { type: 'START', now: t0 });

    // Before endTimeMs -> unchanged.
    const same = workoutReducer(state, { type: 'TICK', now: t0 + 29_999 });
    assert.equal(same, state);
    assert.equal(getRemainingMs(state, t0 + 10_000), 20_000);

    // At endTimeMs -> timed exercise recorded, moves to rest (20s).
    state = workoutReducer(state, { type: 'TICK', now: t0 + 30_000 });
    assert.equal(state.completed.length, 1);
    assert.equal(state.completed[0].exerciseId, 'test-time');
    assert.equal(state.completed[0].recordedAtMs, t0 + 30_000);
    assert.equal(getCurrentStep(state)?.kind, 'rest');
    assert.equal(state.endTimeMs, t0 + 50_000);

    // Rest ends -> moves to repetition exercise, rest NOT added to completed/skipped.
    state = workoutReducer(state, { type: 'TICK', now: t0 + 50_000 });
    assert.equal(state.completed.length, 1);
    assert.equal(state.skipped.length, 0);
    assert.equal(getCurrentStep(state)?.kind, 'exercise');
    assert.equal(state.endTimeMs, null);

    // Repetition step ignores TICK indefinitely.
    const stillWaiting = workoutReducer(state, { type: 'TICK', now: t0 + 5_000_000 });
    assert.equal(stillWaiting, state);

    // COMPLETE_REPS completes set 1 and enters rest (15s).
    state = workoutReducer(state, { type: 'COMPLETE_REPS', now: t0 + 70_000 });
    assert.equal(state.completed.length, 2);
    assert.equal(state.completed[1].exerciseId, 'test-rep');
    assert.equal(state.completed[1].setNumber, 1);
    assert.equal(state.completed[1].recordedAtMs, t0 + 70_000);
    assert.equal(getCurrentStep(state)?.kind, 'rest');
    assert.equal(state.endTimeMs, t0 + 85_000);

    // COMPLETE_REPS ignored during rest.
    assert.equal(workoutReducer(state, { type: 'COMPLETE_REPS', now: t0 + 72_000 }), state);
  });

  it('covers both left and right sides for repetition and stretch perSide exercises', () => {
    const { workout, map } = makeFixture();
    const t0 = 0;
    let state = workoutReducer(createWorkoutState(workout, map), { type: 'START', now: t0 });

    // Skip to test-rep-side left (index 6).
    while (getCurrentStep(state)?.kind === 'rest' || getCurrentStep(state)?.exerciseId !== 'test-rep-side') {
      state = workoutReducer(state, { type: 'SKIP', now: t0 });
    }
    const leftRep = getCurrentStep(state);
    assert.equal(leftRep?.kind, 'exercise');
    if (leftRep?.kind === 'exercise') {
      assert.equal(leftRep.side, 'left');
      assert.equal(leftRep.exerciseType, 'repetition');
    }

    // Complete left side -> right side (no rest between).
    state = workoutReducer(state, { type: 'COMPLETE_REPS', now: t0 + 10_000 });
    const rightRep = getCurrentStep(state);
    assert.equal(rightRep?.kind, 'exercise');
    if (rightRep?.kind === 'exercise') {
      assert.equal(rightRep.side, 'right');
    }

    // Complete right side -> rest (10s).
    state = workoutReducer(state, { type: 'COMPLETE_REPS', now: t0 + 20_000 });
    assert.equal(getCurrentStep(state)?.kind, 'rest');
    assert.equal(state.endTimeMs, t0 + 30_000);

    // Advance past rest to stretch left (25s).
    state = workoutReducer(state, { type: 'TICK', now: t0 + 30_000 });
    const leftStretch = getCurrentStep(state);
    assert.equal(leftStretch?.kind, 'exercise');
    if (leftStretch?.kind === 'exercise') {
      assert.equal(leftStretch.exerciseId, 'test-stretch-side');
      assert.equal(leftStretch.exerciseType, 'stretch');
      assert.equal(leftStretch.side, 'left');
    }
    assert.equal(state.endTimeMs, t0 + 55_000);

    // Complete left stretch -> right stretch (25s, no rest between).
    state = workoutReducer(state, { type: 'TICK', now: t0 + 55_000 });
    const rightStretch = getCurrentStep(state);
    assert.equal(rightStretch?.kind, 'exercise');
    if (rightStretch?.kind === 'exercise') {
      assert.equal(rightStretch.side, 'right');
    }
    assert.equal(state.endTimeMs, t0 + 80_000);

    // Complete right stretch -> workout finished cleanly.
    state = workoutReducer(state, { type: 'TICK', now: t0 + 80_000 });
    assert.equal(state.status, 'finished');
    assert.equal(state.endReason, 'completed');
    assert.equal(state.endedAtMs, t0 + 80_000);
    assert.deepEqual(
      state.completed.map((r) => `${r.exerciseId}:${r.side ?? 'both'}`),
      [
        'test-rep-side:left',
        'test-rep-side:right',
        'test-stretch-side:left',
        'test-stretch-side:right',
      ],
    );
  });
});

describe('PAUSE and RESUME', () => {
  it('stores remainingMs on pause and restores endTimeMs on resume', () => {
    const { workout, map } = makeFixture();
    const t0 = 100_000;
    let state = workoutReducer(createWorkoutState(workout, map), { type: 'START', now: t0 });

    // Pause after 12s of a 30s timed step -> 18s left.
    state = workoutReducer(state, { type: 'PAUSE', now: t0 + 12_000 });
    assert.equal(state.status, 'paused');
    assert.equal(state.endTimeMs, null);
    assert.equal(state.remainingMs, 18_000);
    assert.equal(getRemainingMs(state, t0 + 90_000), 18_000);

    // Pausing again is a no-op.
    assert.equal(workoutReducer(state, { type: 'PAUSE', now: t0 + 15_000 }), state);

    // Returning from background while paused does NOT advance.
    assert.equal(workoutReducer(state, { type: 'TICK', now: t0 + 500_000 }), state);

    // Resume 60s later -> new endTimeMs is resumeTime + 18s.
    const resumeAt = t0 + 72_000;
    state = workoutReducer(state, { type: 'RESUME', now: resumeAt });
    assert.equal(state.status, 'running');
    assert.equal(state.remainingMs, null);
    assert.equal(state.endTimeMs, resumeAt + 18_000);
    assert.equal(state.totalPausedMs, 60_000);

    // Active elapsed time excludes the 60s pause.
    assert.equal(getElapsedActiveMs(state, resumeAt + 5_000), 17_000);

    // Resuming again while running is a no-op.
    assert.equal(workoutReducer(state, { type: 'RESUME', now: resumeAt + 1_000 }), state);
  });

  it('handles pause and resume on repetition steps without inventing a timer', () => {
    const { map, repSingle } = makeFixture();
    const workout: Workout = {
      id: 'lower',
      name: 'Reps Only',
      icon: 'walk',
      sections: [{ name: 'Main workout', items: [{ exerciseId: repSingle.id }] }],
    };

    let state = workoutReducer(createWorkoutState(workout, map), { type: 'START', now: 0 });
    state = workoutReducer(state, { type: 'PAUSE', now: 5_000 });
    assert.equal(state.status, 'paused');
    assert.equal(state.remainingMs, null);
    assert.equal(state.endTimeMs, null);

    // Cannot COMPLETE_REPS while paused.
    assert.equal(workoutReducer(state, { type: 'COMPLETE_REPS', now: 6_000 }), state);

    state = workoutReducer(state, { type: 'RESUME', now: 15_000 });
    assert.equal(state.status, 'running');
    assert.equal(state.endTimeMs, null);
    assert.equal(state.totalPausedMs, 10_000);
  });
});

describe('returning from background (multi-step fast-forward)', () => {
  it('fast-forwards completed timed steps and stops at the next unelapsed timed step', () => {
    const { map, timedSingle, stretchPerSide } = makeFixture();
    const workout: Workout = {
      id: 'core',
      name: 'All Timed',
      icon: 'flame',
      sections: [
        { name: 'Main workout', items: [{ exerciseId: timedSingle.id }] }, // 30s + 20s rest
        { name: 'Cool-down', items: [{ exerciseId: stretchPerSide.id }] }, // 25s left + 25s right
      ],
    };

    const t0 = 1_000;
    let state = workoutReducer(createWorkoutState(workout, map), { type: 'START', now: t0 });

    // Background for 62s: 30s plank done + 20s rest done + 12s into left stretch (13s left).
    state = workoutReducer(state, { type: 'TICK', now: t0 + 62_000 });
    assert.equal(state.status, 'running');
    const step = getCurrentStep(state);
    assert.equal(step?.kind, 'exercise');
    if (step?.kind === 'exercise') {
      assert.equal(step.exerciseId, 'test-stretch-side');
      assert.equal(step.side, 'left');
    }
    assert.equal(state.endTimeMs, t0 + 75_000);
    assert.equal(getRemainingMs(state, t0 + 62_000), 13_000);
    assert.equal(state.completed.length, 1);
    assert.equal(state.completed[0].recordedAtMs, t0 + 30_000);

    // Background past the end of everything (total 100s) -> finishes at exact last end timestamp.
    state = workoutReducer(state, { type: 'TICK', now: t0 + 500_000 });
    assert.equal(state.status, 'finished');
    assert.equal(state.endReason, 'completed');
    assert.equal(state.endedAtMs, t0 + 100_000);
    assert.deepEqual(
      state.completed.map((r) => [r.exerciseId, r.side, r.recordedAtMs]),
      [
        ['test-time', null, t0 + 30_000],
        ['test-stretch-side', 'left', t0 + 75_000],
        ['test-stretch-side', 'right', t0 + 100_000],
      ],
    );
  });

  it('stops fast-forwarding when it reaches a repetition exercise', () => {
    const { workout, map } = makeFixture();
    const t0 = 0;
    let state = workoutReducer(createWorkoutState(workout, map), { type: 'START', now: t0 });

    // Background for 10 minutes: timed warm-up (30s) + rest (20s) complete, must wait on test-rep.
    state = workoutReducer(state, { type: 'TICK', now: t0 + 600_000 });
    assert.equal(state.status, 'running');
    const step = getCurrentStep(state);
    assert.equal(step?.kind, 'exercise');
    if (step?.kind === 'exercise') {
      assert.equal(step.exerciseId, 'test-rep');
    }
    assert.equal(state.endTimeMs, null);
    assert.equal(state.completed.length, 1);
    assert.equal(state.skipped.length, 0);
  });
});

describe('SKIP, PREVIOUS, RESTART, FINISH_EARLY', () => {
  it('records skipped exercises separately and ignores rest skips', () => {
    const { workout, map } = makeFixture();
    const t0 = 0;
    let state = workoutReducer(createWorkoutState(workout, map), { type: 'START', now: t0 });

    // Skip timed exercise -> recorded in skipped.
    state = workoutReducer(state, { type: 'SKIP', now: t0 + 3_000 });
    assert.equal(state.skipped.length, 1);
    assert.equal(state.completed.length, 0);
    assert.equal(state.skipped[0].exerciseId, 'test-time');
    assert.equal(getCurrentStep(state)?.kind, 'rest');

    // Skip rest -> NOT recorded in skipped or completed.
    state = workoutReducer(state, { type: 'SKIP', now: t0 + 4_000 });
    assert.equal(state.skipped.length, 1);
    assert.equal(state.completed.length, 0);
    assert.equal(getCurrentStep(state)?.kind, 'exercise');

    // Pause, then skip -> stays paused with remainingMs set for next timed step (rest: 15s).
    state = workoutReducer(state, { type: 'PAUSE', now: t0 + 5_000 });
    state = workoutReducer(state, { type: 'SKIP', now: t0 + 6_000 });
    assert.equal(state.status, 'paused');
    assert.equal(state.skipped.length, 2);
    assert.equal(getCurrentStep(state)?.kind, 'rest');
    assert.equal(state.remainingMs, 15_000);
    assert.equal(state.endTimeMs, null);
  });

  it('supports PREVIOUS with mutual exclusion between completed and skipped', () => {
    const { workout, map } = makeFixture();
    const t0 = 0;
    let state = workoutReducer(createWorkoutState(workout, map), { type: 'START', now: t0 });

    // PREVIOUS at step 0 is a no-op.
    assert.equal(workoutReducer(state, { type: 'PREVIOUS', now: t0 }), state);

    // Complete step 0 via TICK, then go PREVIOUS -> step 0 record cleared and timer restarted.
    state = workoutReducer(state, { type: 'TICK', now: t0 + 30_000 });
    assert.equal(state.completed.length, 1);

    state = workoutReducer(state, { type: 'PREVIOUS', now: t0 + 32_000 });
    assert.equal(state.currentStepIndex, 0);
    assert.equal(state.completed.length, 0);
    assert.equal(state.skipped.length, 0);
    assert.equal(state.endTimeMs, t0 + 62_000);

    // Now skip step 0 -> only in skipped, never in completed.
    state = workoutReducer(state, { type: 'SKIP', now: t0 + 35_000 });
    assert.equal(state.completed.length, 0);
    assert.equal(state.skipped.length, 1);

    // Go PREVIOUS again and complete it -> only in completed, never in skipped.
    state = workoutReducer(state, { type: 'PREVIOUS', now: t0 + 36_000 });
    assert.equal(state.skipped.length, 0);
    state = workoutReducer(state, { type: 'TICK', now: t0 + 66_000 });
    assert.equal(state.completed.length, 1);
    assert.equal(state.skipped.length, 0);
  });

  it('restarts cleanly from paused or finished state', () => {
    const { workout, map } = makeFixture();
    const t0 = 1_000;
    let state = workoutReducer(createWorkoutState(workout, map), { type: 'START', now: t0 });
    state = workoutReducer(state, { type: 'SKIP', now: t0 + 2_000 });
    state = workoutReducer(state, { type: 'FINISH_EARLY', now: t0 + 5_000 });
    assert.equal(state.status, 'finished');

    const restarted = workoutReducer(state, { type: 'RESTART', now: t0 + 100_000 });
    assert.equal(restarted.status, 'running');
    assert.equal(restarted.currentStepIndex, 0);
    assert.equal(restarted.completed.length, 0);
    assert.equal(restarted.skipped.length, 0);
    assert.equal(restarted.totalPausedMs, 0);
    assert.equal(restarted.endedAtMs, null);
    assert.equal(restarted.endReason, null);
    assert.equal(restarted.startedAtMs, t0 + 100_000);
    assert.equal(restarted.endTimeMs, t0 + 130_000);
  });

  it('finishes early without fabricating unreached exercises and counts final pause', () => {
    const { workout, map } = makeFixture();
    const t0 = 0;
    let state = workoutReducer(createWorkoutState(workout, map), { type: 'START', now: t0 });
    state = workoutReducer(state, { type: 'TICK', now: t0 + 30_000 }); // test-time completed
    state = workoutReducer(state, { type: 'SKIP', now: t0 + 31_000 }); // skip rest
    state = workoutReducer(state, { type: 'SKIP', now: t0 + 32_000 }); // skip test-rep set 1
    state = workoutReducer(state, { type: 'PAUSE', now: t0 + 35_000 });
    state = workoutReducer(state, { type: 'FINISH_EARLY', now: t0 + 55_000 });

    assert.equal(state.status, 'finished');
    assert.equal(state.endReason, 'early');
    assert.equal(state.totalPausedMs, 20_000);
    assert.equal(state.endTimeMs, null);
    assert.equal(state.remainingMs, null);
    assert.equal(getCurrentStep(state), null);

    const snapshot = buildSessionSnapshot(state);
    assert.equal(snapshot.completed.length, 1);
    assert.equal(snapshot.skipped.length, 1);
    assert.equal(snapshot.totalExerciseSteps, 7);
    assert.equal(snapshot.endReason, 'early');
    assert.equal(snapshot.steps.length, state.steps.length);
  });

  it('runs a real workout end-to-end with zero overlap between completed and skipped', () => {
    const core = workouts.find((w) => w.id === 'core');
    if (!core) throw new Error('Expected core workout to exist');
    let now = 1_700_000_000_000;
    let state = workoutReducer(createWorkoutState(core, exerciseMap), { type: 'START', now });

    let safetyCounter = 0;
    while (state.status !== 'finished') {
      assert.ok(safetyCounter++ < 200, 'Workout loop exceeded safety limit');
      const step = getCurrentStep(state);
      if (!step) throw new Error('Expected active step while workout is not finished');

      if (step.kind === 'rest') {
        now = state.endTimeMs ?? now;
        state = workoutReducer(state, { type: 'TICK', now });
      } else if (step.exerciseId === 'v-up') {
        state = workoutReducer(state, { type: 'SKIP', now });
      } else if (step.exerciseType === 'repetition') {
        now += 10_000;
        state = workoutReducer(state, { type: 'COMPLETE_REPS', now });
      } else {
        now = state.endTimeMs ?? now;
        state = workoutReducer(state, { type: 'TICK', now });
      }
    }

    const progress = getWorkoutProgress(state);
    assert.equal(state.endReason, 'completed');
    assert.equal(progress.completedCount + progress.skippedCount, progress.totalExerciseSteps);
    assert.equal(progress.skippedCount, 1);
    assert.equal(state.skipped[0].exerciseId, 'v-up');
  });
});
