import type { ExerciseStep, SessionSnapshot, WorkoutEngineState } from './engine';
import type { SectionName } from './types';

export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationSummary(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins} min`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function formatDateTime(ms: number): string {
  const date = new Date(ms);
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const hours24 = date.getHours();
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${weekdays[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()} · ${hours12}:${mins} ${period}`;
}

export function getNextExerciseStep(state: WorkoutEngineState): ExerciseStep | null {
  for (let i = state.currentStepIndex + 1; i < state.steps.length; i++) {
    const step = state.steps[i];
    if (step.kind === 'exercise') return step;
  }
  return null;
}

export function getCompletedExercisePosition(state: WorkoutEngineState): {
  current: number;
  total: number;
} {
  let total = 0;
  let current = 0;
  for (let i = 0; i < state.steps.length; i++) {
    if (state.steps[i].kind === 'exercise') {
      total++;
      if (i <= state.currentStepIndex) {
        current++;
      }
    }
  }
  return { current: Math.max(1, Math.min(current, total)), total };
}

export interface SectionSummary {
  sectionName: SectionName;
  total: number;
  completed: number;
  skipped: number;
}

export function getSectionSummaries(snapshot: SessionSnapshot): SectionSummary[] {
  const order: SectionName[] = [];
  const map = new Map<SectionName, SectionSummary>();

  for (const step of snapshot.steps) {
    if (step.kind !== 'exercise') continue;
    let entry = map.get(step.sectionName);
    if (!entry) {
      entry = { sectionName: step.sectionName, total: 0, completed: 0, skipped: 0 };
      map.set(step.sectionName, entry);
      order.push(step.sectionName);
    }
    entry.total++;
  }

  for (const rec of snapshot.completed) {
    const entry = map.get(rec.sectionName);
    if (entry) entry.completed++;
  }

  for (const rec of snapshot.skipped) {
    const entry = map.get(rec.sectionName);
    if (entry) entry.skipped++;
  }

  return order.map((name) => map.get(name)!);
}
