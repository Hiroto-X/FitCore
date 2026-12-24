import { getStepDurationMs } from './plan';
import type {
  EngineStatus,
  EngineStep,
  ExerciseStep,
  ExerciseStepRecord,
  WorkoutEngineAction,
  WorkoutEngineState,
} from './types';

function makeRecord(step: ExerciseStep, recordedAtMs: number): ExerciseStepRecord {
  return {
    stepKey: step.stepKey,
    stepIndex: step.stepIndex,
    sectionName: step.sectionName,
    exerciseId: step.exerciseId,
    exerciseName: step.exerciseName,
    exerciseType: step.exerciseType,
    setNumber: step.setNumber,
    totalSets: step.totalSets,
    side: step.side,
    targetReps: step.targetReps,
    durationSeconds: step.durationSeconds,
    recordedAtMs,
  };
}

function removeByStepKey(
  records: readonly ExerciseStepRecord[],
  stepKey: string,
): ExerciseStepRecord[] {
  return records.filter((record) => record.stepKey !== stepKey);
}

function recordCompleted(
  state: WorkoutEngineState,
  step: ExerciseStep,
  recordedAtMs: number,
): Pick<WorkoutEngineState, 'completed' | 'skipped'> {
  return {
    completed: [...removeByStepKey(state.completed, step.stepKey), makeRecord(step, recordedAtMs)],
    skipped: removeByStepKey(state.skipped, step.stepKey),
  };
}

function recordSkipped(
  state: WorkoutEngineState,
  step: ExerciseStep,
  recordedAtMs: number,
): Pick<WorkoutEngineState, 'completed' | 'skipped'> {
  return {
    completed: removeByStepKey(state.completed, step.stepKey),
    skipped: [...removeByStepKey(state.skipped, step.stepKey), makeRecord(step, recordedAtMs)],
  };
}

function clearStepRecords(
  state: WorkoutEngineState,
  step: EngineStep,
): Pick<WorkoutEngineState, 'completed' | 'skipped'> {
  if (step.kind !== 'exercise') {
    return { completed: state.completed, skipped: state.skipped };
  }
  return {
    completed: removeByStepKey(state.completed, step.stepKey),
    skipped: removeByStepKey(state.skipped, step.stepKey),
  };
}

function enterStep(
  state: WorkoutEngineState,
  stepIndex: number,
  status: EngineStatus,
  now: number,
): WorkoutEngineState {
  const step = state.steps[stepIndex];
  if (!step) {
    return {
      ...state,
      status: 'finished',
      currentStepIndex: state.steps.length,
      endTimeMs: null,
      remainingMs: null,
      pausedAtMs: null,
      endedAtMs: now,
      endReason: 'completed',
    };
  }

  const durationMs = getStepDurationMs(step);
  if (status === 'paused') {
    return {
      ...state,
      status: 'paused',
      currentStepIndex: stepIndex,
      endTimeMs: null,
      remainingMs: durationMs,
    };
  }

  return {
    ...state,
    status: 'running',
    currentStepIndex: stepIndex,
    endTimeMs: durationMs !== null ? now + durationMs : null,
    remainingMs: null,
  };
}

function advanceTimers(state: WorkoutEngineState, now: number): WorkoutEngineState {
  let next = state;
  while (next.status === 'running' && next.endTimeMs !== null && now >= next.endTimeMs) {
    const stepEndMs = next.endTimeMs;
    const currentStep = next.steps[next.currentStepIndex];
    if (!currentStep) {
      return {
        ...next,
        status: 'finished',
        endTimeMs: null,
        remainingMs: null,
        pausedAtMs: null,
        endedAtMs: stepEndMs,
        endReason: 'completed',
      };
    }

    const updatedRecords =
      currentStep.kind === 'exercise'
        ? recordCompleted(next, currentStep, stepEndMs)
        : { completed: next.completed, skipped: next.skipped };

    next = enterStep(
      { ...next, ...updatedRecords },
      next.currentStepIndex + 1,
      'running',
      stepEndMs,
    );
  }
  return next;
}

export function workoutReducer(
  state: WorkoutEngineState,
  action: WorkoutEngineAction,
): WorkoutEngineState {
  switch (action.type) {
    case 'START': {
      if (state.status !== 'idle') return state;
      const started: WorkoutEngineState = {
        ...state,
        startedAtMs: action.now,
        endedAtMs: null,
        pausedAtMs: null,
        totalPausedMs: 0,
        endReason: null,
        completed: [],
        skipped: [],
      };
      return enterStep(started, 0, 'running', action.now);
    }

    case 'COMPLETE_REPS': {
      if (state.status !== 'running') return state;
      const currentStep = state.steps[state.currentStepIndex];
      if (!currentStep || currentStep.kind !== 'exercise') return state;
      if (currentStep.exerciseType !== 'repetition') return state;

      const updatedRecords = recordCompleted(state, currentStep, action.now);
      return enterStep(
        { ...state, ...updatedRecords },
        state.currentStepIndex + 1,
        'running',
        action.now,
      );
    }

    case 'PAUSE': {
      if (state.status !== 'running') return state;
      const remainingMs =
        state.endTimeMs !== null ? Math.max(0, state.endTimeMs - action.now) : null;
      return {
        ...state,
        status: 'paused',
        endTimeMs: null,
        remainingMs,
        pausedAtMs: action.now,
      };
    }

    case 'RESUME': {
      if (state.status !== 'paused') return state;
      const pauseDelta =
        state.pausedAtMs !== null ? Math.max(0, action.now - state.pausedAtMs) : 0;
      const endTimeMs =
        state.remainingMs !== null ? action.now + state.remainingMs : null;
      return {
        ...state,
        status: 'running',
        endTimeMs,
        remainingMs: null,
        pausedAtMs: null,
        totalPausedMs: state.totalPausedMs + pauseDelta,
      };
    }

    case 'TICK': {
      if (state.status !== 'running' || state.endTimeMs === null) return state;
      if (action.now < state.endTimeMs) return state;
      return advanceTimers(state, action.now);
    }

    case 'SKIP': {
      if (state.status !== 'running' && state.status !== 'paused') return state;
      const currentStep = state.steps[state.currentStepIndex];
      if (!currentStep) return state;

      const updatedRecords =
        currentStep.kind === 'exercise'
          ? recordSkipped(state, currentStep, action.now)
          : { completed: state.completed, skipped: state.skipped };

      return enterStep(
        { ...state, ...updatedRecords },
        state.currentStepIndex + 1,
        state.status,
        action.now,
      );
    }

    case 'PREVIOUS': {
      if (state.status !== 'running' && state.status !== 'paused') return state;
      if (state.currentStepIndex <= 0) return state;

      const prevIndex = state.currentStepIndex - 1;
      const prevStep = state.steps[prevIndex];
      const updatedRecords = clearStepRecords(state, prevStep);

      return enterStep(
        { ...state, ...updatedRecords },
        prevIndex,
        state.status,
        action.now,
      );
    }

    case 'RESTART': {
      const reset: WorkoutEngineState = {
        ...state,
        startedAtMs: action.now,
        endedAtMs: null,
        pausedAtMs: null,
        totalPausedMs: 0,
        endReason: null,
        endTimeMs: null,
        remainingMs: null,
        completed: [],
        skipped: [],
      };
      return enterStep(reset, 0, 'running', action.now);
    }

    case 'FINISH_EARLY': {
      if (state.status !== 'running' && state.status !== 'paused') return state;
      const extraPausedMs =
        state.status === 'paused' && state.pausedAtMs !== null
          ? Math.max(0, action.now - state.pausedAtMs)
          : 0;
      return {
        ...state,
        status: 'finished',
        endTimeMs: null,
        remainingMs: null,
        pausedAtMs: null,
        totalPausedMs: state.totalPausedMs + extraPausedMs,
        endedAtMs: action.now,
        endReason: 'early',
      };
    }
  }
}
