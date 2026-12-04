import { describe, expect, it } from 'vitest';
import type { Exercise, Routine, SetLog } from '../types';
import { suggest } from './progression';
import { buildSlots, workingSetTotal } from './sequence';
import { e1rm, volume, weekStart } from './stats';
import { fmtWeight, parseWeight } from './units';

const routine: Routine = {
  id: 'r',
  name: 'R',
  day: 'mon',
  estMinutes: [30, 35],
  groups: [
    { label: 'A', rounds: 3, restSec: 120, items: [{ exerciseId: 'a1' }, { exerciseId: 'a2' }] },
    { label: 'B', rounds: 2, restSec: 60, items: [{ exerciseId: 'b1' }, { exerciseId: 'b2' }] },
  ],
};

const set = (reps: number, weight = 50, round = 1): SetLog => ({
  workoutId: 1, routineId: 'r', exerciseId: 'x', group: 'A', round, warmup: false, weight, reps, completedAt: 0,
});

const ex = (region: Exercise['region'] = 'upper'): Exercise => ({
  id: 'x', name: 'X', region, equipment: 'dumbbell', muscles: ['chest'], type: 'weight_reps',
});
const inc = { upper: { min: 2.5, max: 5 }, lower: { min: 5, max: 10 } };
const item = { exerciseId: 'x', repMin: 8, repMax: 12 };

describe('sequence', () => {
  it('alternates supersets and rests only after the last exercise in a round', () => {
    const s = buildSlots(routine, {}, {});
    expect(s.slice(0, 4).map((x) => `${x.exerciseId}${x.round}:${x.restAfter}`)).toEqual([
      'a11:0', 'a21:120', 'a12:0', 'a22:120',
    ]);
    expect(s.length).toBe(10);
    expect(s[s.length - 1].restAfter).toBe(0);
  });

  it('runs straight sets when split, resting after each', () => {
    const s = buildSlots(routine, {}, { A: true });
    expect(s.slice(0, 4).map((x) => `${x.exerciseId}${x.round}:${x.restAfter}`)).toEqual([
      'a11:120', 'a12:120', 'a13:120', 'a21:120',
    ]);
  });

  it('respects round overrides', () => {
    expect(workingSetTotal(routine)).toBe(10);
    expect(workingSetTotal(routine, { A: 2 })).toBe(8);
    expect(buildSlots(routine, { A: 2, B: 2 }, {}).length).toBe(8);
  });
});

describe('progression', () => {
  it('increases when every set hits repMax, by the smallest regional increment', () => {
    expect(suggest(ex(), item, [[set(12), set(12), set(13)]], inc)).toEqual({ kind: 'increase', weight: 52.5 });
    expect(suggest(ex('lower'), item, [[set(12, 100)]], inc)).toEqual({ kind: 'increase', weight: 105 });
  });
  it('keeps weight within the range', () => {
    expect(suggest(ex(), item, [[set(12), set(10), set(9)]], inc).kind).toBe('keep');
  });
  it('decreases only after two sessions below repMin', () => {
    const low = [set(7), set(6), set(8)];
    expect(suggest(ex(), item, [low], inc).kind).toBe('keep');
    expect(suggest(ex(), item, [low, low], inc)).toEqual({ kind: 'decrease', weight: 47.5 });
  });
  it('gives nothing without history', () => {
    expect(suggest(ex(), item, [], inc).kind).toBe('none');
  });
});

describe('stats and units', () => {
  it('computes e1RM and volume excluding warm-ups', () => {
    expect(e1rm(100, 1)).toBe(100);
    expect(Math.round(e1rm(100, 10))).toBe(133);
    expect(volume([set(10), { ...set(10), warmup: true }])).toBe(500);
  });
  it('starts weeks on Monday', () => {
    const wed = new Date(2026, 11, 2, 15).getTime(); // Wed 2 Dec 2026
    expect(new Date(weekStart(wed)).getDate()).toBe(30); // Mon 30 Nov
  });
  it('round-trips kg', () => {
    expect(fmtWeight(parseWeight('20', 'kg'), 'kg')).toBe('20');
    expect(fmtWeight(parseWeight('52.5', 'lbs'), 'lbs')).toBe('52.5');
  });
});
