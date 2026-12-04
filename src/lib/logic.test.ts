import { describe, expect, it } from 'vitest';
import type { Exercise, Routine, SetLog } from '../types';
import { compare, funFacts } from './funfacts';
import { youtubeMusicUrl } from './music';
import { effectiveSuggestion, prefill, type Session } from './prefill';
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
  it('increases when every set hits repMax, by the smallest jump the equipment allows', () => {
    expect(suggest(ex(), item, [[set(12), set(12), set(13)]], inc)).toEqual({ kind: 'increase', weight: 55 });
    expect(suggest({ ...ex(), equipment: 'bodyweight' }, item, [[set(12)]], inc)).toEqual({ kind: 'increase', weight: 52.5 });
    expect(suggest(ex('lower'), item, [[set(12, 100)]], inc)).toEqual({ kind: 'increase', weight: 105 });
  });
  it('keeps weight within the range', () => {
    expect(suggest(ex(), item, [[set(12), set(10), set(9)]], inc).kind).toBe('keep');
  });
  it('decreases only after two sessions below repMin', () => {
    const low = [set(7), set(6), set(8)];
    expect(suggest(ex(), item, [low], inc).kind).toBe('keep');
    expect(suggest(ex(), item, [low, low], inc)).toEqual({ kind: 'decrease', weight: 45 });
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

describe('prefill', () => {
  const session = (routineId: string, workoutId: number, sets: SetLog[]): Session => ({ workoutId, routineId, startedAt: 0, sets });
  const it_ = { exerciseId: 'x', repMin: 8, repMax: 12 };

  it('starts from the last time the exercise was done in any routine', () => {
    const other = session('other', 9, [set(10, 60, 1), set(9, 60, 2)]);
    expect(prefill(ex(), it_, 2, { kind: 'none' }, other, undefined)).toEqual({ weight: 60, reps: 9 });
    // round beyond last session's sets falls back to its last set's weight
    expect(prefill(ex(), it_, 3, { kind: 'none' }, other, undefined).weight).toBe(60);
  });

  it('lets this session override, then progression, then history', () => {
    const last = session('r', 5, [set(12, 50, 1)]);
    const earlier = { ...set(10, 55, 1) };
    expect(prefill(ex(), it_, 2, { kind: 'increase', weight: 52.5 }, last, earlier).weight).toBe(55);
    expect(prefill(ex(), it_, 1, { kind: 'increase', weight: 52.5 }, last, undefined)).toEqual({ weight: 52.5, reps: 8 });
  });

  it('drops a routine progression when another routine did the exercise more recently', () => {
    const routineLast = [{ ...set(12), workoutId: 5 }];
    const inc = { kind: 'increase', weight: 52.5 } as const;
    expect(effectiveSuggestion(inc, routineLast, session('other', 9, [])).kind).toBe('none');
    expect(effectiveSuggestion(inc, routineLast, session('r', 5, []))).toEqual(inc);
  });
});

describe('fun facts', () => {
  it('compares with the biggest thing lifted at least once', () => {
    expect(compare(4_400).label).toBe('a Volvo XC90');
    expect(compare(13_000).label).toBe('an African elephant');
    expect(compare(320_000).label).toBe('2 houses');
    expect(compare(8).label).toBe('part of a Thanksgiving turkey');
  });
  it('says nothing before the first workout, and builds facts after', () => {
    expect(funFacts({ workouts: 0, totalVolume: 0, lastVolume: 0, sets: 0, reps: 0, trainingSec: 0, holdSec: 0, heaviest: 0 })).toEqual([]);
    const f = funFacts({ workouts: 12, totalVolume: 330_000, lastVolume: 4_500, sets: 200, reps: 2_000, trainingSec: 6 * 3600, holdSec: 600, heaviest: 120 });
    expect(f[0].text).toContain('2.1 houses');
    expect(f[1].text).toContain('Volvo XC90');
    expect(f.length).toBe(7);
  });
});

describe('music', () => {
  it('opens the YouTube Music app on Android, the website elsewhere', () => {
    expect(youtubeMusicUrl('Mozilla/5.0 (Linux; Android 14; SM-S918B)')).toMatch(/^intent:\/\/music\.youtube\.com\/.*package=com\.google\.android\.apps\.youtube\.music.*browser_fallback_url=/);
    expect(youtubeMusicUrl('Mozilla/5.0 (Windows NT 10.0)')).toBe('https://music.youtube.com/');
  });
});
