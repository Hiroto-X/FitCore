/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getMonthGrid, toDateKey } from '../date-utils';
import { computeStreaks, getSessionsForDate, groupSessionsByDateKey } from '../storage/logic';
import type { StoredSessionRecord } from '../storage/types';

const today = new Date(2026, 11, 24, 12, 0);
const keys = (...k: string[]) =>
  k.map((key, i) => {
    const [y, m, d] = key.split('-').map(Number);
    return at(`k${i}`, new Date(y, m - 1, d, 12));
  });
const at = (id: string, date: Date) => ({ id, endedAtMs: date.getTime() }) as StoredSessionRecord;

describe('computeStreaks', () => {
  it('is zero with no history', () => {
    assert.deepEqual(computeStreaks(keys(), today), { current: 0, longest: 0 });
  });

  it('keeps yesterday’s streak while today has no workout', () => {
    assert.deepEqual(computeStreaks(keys('2026-12-22', '2026-12-23'), today), { current: 2, longest: 2 });
  });

  it('adds today, and breaks after a missed day', () => {
    assert.equal(computeStreaks(keys('2026-12-23', '2026-12-24'), today).current, 2);
    assert.equal(computeStreaks(keys('2026-12-22'), today).current, 0);
  });

  it('finds an older longest streak in unsorted input', () => {
    const data = keys('2026-12-24', '2026-11-03', '2026-11-01', '2026-11-02');
    assert.deepEqual(computeStreaks(data, today), { current: 1, longest: 3 });
  });

  it('crosses month, year, leap day and DST boundaries', () => {
    assert.equal(computeStreaks(keys('2025-12-31', '2026-01-01'), today).longest, 2);
    assert.equal(computeStreaks(keys('2024-02-28', '2024-02-29', '2024-03-01'), today).longest, 3);
    assert.equal(computeStreaks(keys('2026-03-07', '2026-03-08', '2026-03-09'), today).longest, 3);
  });
});

describe('date grouping', () => {
  const sessions = [
    at('late', new Date(2026, 11, 23, 23, 59)),
    at('early', new Date(2026, 11, 23, 0, 0)),
    at('next', new Date(2026, 11, 24, 0, 0)),
  ];

  it('groups by local calendar day, split at local midnight', () => {
    const grouped = groupSessionsByDateKey(sessions);
    assert.deepEqual(grouped.get('2026-12-23')?.map((x) => x.id), ['late', 'early']);
    assert.deepEqual(grouped.get('2026-12-24')?.map((x) => x.id), ['next']);
  });

  it('counts several workouts in one day once', () => {
    assert.deepEqual(computeStreaks(sessions.slice(0, 2), today), { current: 1, longest: 1 });
  });

  it('returns a day’s sessions, or none', () => {
    assert.equal(getSessionsForDate(sessions, new Date(2026, 11, 23)).length, 2);
    assert.equal(getSessionsForDate(sessions, new Date(2026, 11, 20)).length, 0);
  });
});

describe('getMonthGrid', () => {
  it('pads to whole Sunday-first weeks', () => {
    const cells = getMonthGrid(2026, 11);
    assert.equal(cells.length, 35);
    assert.equal(cells.findIndex((d) => d !== null), 2);
    assert.equal(cells.filter(Boolean).length, 31);
  });

  it('handles leap February and year rollover', () => {
    assert.equal(getMonthGrid(2028, 1).filter(Boolean).length, 29);
    const first = getMonthGrid(2026, 12).find((d) => d !== null)!;
    assert.equal(toDateKey(first), '2027-01-01');
  });
});
