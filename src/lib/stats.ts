import type { SetLog } from '../types';

/** Epley estimated one-rep max. */
export function e1rm(weight: number, reps: number) {
  if (!weight || !reps) return 0;
  return reps === 1 ? weight : weight * (1 + reps / 30);
}

export const working = (sets: SetLog[]) => sets.filter((s) => !s.warmup);

export function volume(sets: SetLog[]) {
  return working(sets).reduce((v, s) => v + (s.weight ?? 0) * (s.reps ?? 0), 0);
}

export function bestSet(sets: SetLog[]): SetLog | undefined {
  let best: SetLog | undefined;
  for (const s of working(sets)) {
    if (!s.weight || !s.reps) continue;
    if (!best || e1rm(s.weight, s.reps) > e1rm(best.weight!, best.reps!)) best = s;
  }
  return best;
}

export function bestE1rm(sets: SetLog[]) {
  const b = bestSet(sets);
  return b ? e1rm(b.weight!, b.reps!) : 0;
}

/** Monday 00:00 of the week containing `d`. */
export function weekStart(d: Date | number) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const dow = (x.getDay() + 6) % 7; // Mon=0
  x.setDate(x.getDate() - dow);
  return x.getTime();
}

export const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

export function todayKey(d = new Date()) {
  return DAY_KEYS[(d.getDay() + 6) % 7];
}

export function sameDay(a: number, b: number) {
  const x = new Date(a);
  const y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}
