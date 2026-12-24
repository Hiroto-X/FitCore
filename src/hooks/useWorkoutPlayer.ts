import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { playCue } from '../cues';
import { exerciseMap, workouts } from '../data';
import {
  createWorkoutState,
  getCurrentStep,
  getRemainingMs,
  workoutReducer,
  type WorkoutEngineAction,
  type WorkoutEngineState,
} from '../engine';
import {
  clearActiveSession,
  loadAnyActiveSession,
  saveActiveGuidedSession,
} from '../session-storage';

const KEEP_AWAKE_TAG = 'fitcore-guided-workout';

function makeInitialState(workoutId: string): WorkoutEngineState | null {
  const workout = workouts.find((w) => w.id === workoutId);
  if (!workout) return null;
  return createWorkoutState(workout, exerciseMap);
}

interface PlayerInternalState {
  ready: boolean;
  engine: WorkoutEngineState | null;
}

type InternalAction =
  | { type: 'HYDRATE'; engine: WorkoutEngineState | null }
  | { type: 'ENGINE'; action: WorkoutEngineAction };

function internalReducer(prev: PlayerInternalState, msg: InternalAction): PlayerInternalState {
  if (msg.type === 'HYDRATE') {
    return { ready: true, engine: msg.engine };
  }
  if (!prev.engine) return prev;
  const nextEngine = workoutReducer(prev.engine, msg.action);
  if (nextEngine === prev.engine) return prev;
  return { ready: true, engine: nextEngine };
}

export function useWorkoutPlayer(workoutId: string | undefined, shouldResume: boolean) {
  const [internal, dispatchInternal] = useReducer(internalReducer, {
    ready: false,
    engine: null,
  });
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const prevStepIndexRef = useRef<number | null>(null);
  const prevStatusRef = useRef<string | null>(null);
  const lastTickSecondRef = useRef<number | null>(null);

  // Hydrate either a saved session (when resuming) or a brand new started session.
  useEffect(() => {
    let active = true;
    async function init() {
      if (!workoutId) {
        if (active) dispatchInternal({ type: 'HYDRATE', engine: null });
        return;
      }

      if (shouldResume) {
        const saved = await loadAnyActiveSession();
        if (!active) return;
        if (saved && saved.mode === 'guided' && saved.state.workoutId === workoutId) {
          const now = Date.now();
          setNowMs(now);
          const caughtUp =
            saved.state.status === 'running'
              ? workoutReducer(saved.state, { type: 'TICK', now })
              : saved.state;
          dispatchInternal({ type: 'HYDRATE', engine: caughtUp });
          return;
        }
      }

      const fresh = makeInitialState(workoutId);
      if (!active) return;
      if (!fresh) {
        dispatchInternal({ type: 'HYDRATE', engine: null });
        return;
      }
      const now = Date.now();
      setNowMs(now);
      const started = workoutReducer(fresh, { type: 'START', now });
      dispatchInternal({ type: 'HYDRATE', engine: started });
      void playCue('start');
    }

    void init();
    return () => {
      active = false;
    };
  }, [workoutId, shouldResume]);

  const state = internal.engine;

  // Persist active/paused sessions automatically; clear when finished.
  useEffect(() => {
    if (!internal.ready || !state) return;
    if (state.status === 'running' || state.status === 'paused') {
      void saveActiveGuidedSession(state);
    } else if (state.status === 'finished') {
      void clearActiveSession();
    }
  }, [internal.ready, state]);

  // Keep the screen awake while actively running a workout.
  useEffect(() => {
    if (state?.status === 'running') {
      void activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
      return () => {
        void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
      };
    }
    void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
  }, [state?.status]);

  // Fire sound/haptic cues on step transitions and workout finish.
  useEffect(() => {
    if (!state) return;
    const prevStep = prevStepIndexRef.current;
    const prevStatus = prevStatusRef.current;

    if (prevStatus !== null && prevStatus !== 'finished' && state.status === 'finished') {
      void playCue('finish');
    } else if (prevStep !== null && prevStep !== state.currentStepIndex && state.status === 'running') {
      const previousStepObj = state.steps[prevStep];
      if (previousStepObj?.kind === 'rest') {
        void playCue('restEnd');
      } else {
        void playCue('complete');
      }
      lastTickSecondRef.current = null;
    }

    prevStepIndexRef.current = state.currentStepIndex;
    prevStatusRef.current = state.status;
  }, [state]);

  // Drive timed countdowns and 3-2-1 countdown cues from endTimeMs.
  useEffect(() => {
    if (!state || state.status !== 'running' || state.endTimeMs === null) {
      return;
    }

    const tick = () => {
      const now = Date.now();
      setNowMs(now);
      const remaining = getRemainingMs(state, now);
      if (remaining !== null) {
        const secs = Math.ceil(remaining / 1000);
        if (secs >= 1 && secs <= 3 && lastTickSecondRef.current !== secs) {
          lastTickSecondRef.current = secs;
          void playCue('tick');
        }
      }
      dispatchInternal({ type: 'ENGINE', action: { type: 'TICK', now } });
    };

    const intervalId = setInterval(tick, 250);
    return () => clearInterval(intervalId);
  }, [state?.status, state?.endTimeMs, state?.currentStepIndex]);

  // Catch up immediately when returning from background.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        const now = Date.now();
        setNowMs(now);
        dispatchInternal({ type: 'ENGINE', action: { type: 'TICK', now } });
      }
    });
    return () => subscription.remove();
  }, []);

  const dispatch = useCallback((type: WorkoutEngineAction['type']) => {
    const now = Date.now();
    setNowMs(now);
    if (type === 'RESTART') {
      lastTickSecondRef.current = null;
      void playCue('start');
    }
    dispatchInternal({
      type: 'ENGINE',
      action: { type, now } as WorkoutEngineAction,
    });
  }, []);

  const saveNow = useCallback(async () => {
    if (state && (state.status === 'running' || state.status === 'paused')) {
      await saveActiveGuidedSession(state);
    }
  }, [state]);

  const currentStep = state ? getCurrentStep(state) : null;
  const remainingMs = state ? getRemainingMs(state, nowMs) : null;

  return {
    ready: internal.ready,
    state,
    currentStep,
    remainingMs,
    nowMs,
    dispatch,
    saveNow,
  };
}
