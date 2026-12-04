import type { Suggestion } from './progression';
import type { Exercise, RoutineItem, SetLog } from '../types';

export interface SetValues {
  weight?: number | null;
  reps?: number | null;
  seconds?: number | null;
  secondsR?: number | null;
}

/** Working sets of one exercise from one finished workout. */
export interface Session {
  workoutId: number;
  routineId: string;
  startedAt: number;
  sets: SetLog[]; // sorted by round
}

/**
 * Progression is judged per routine, but only applies when this routine's session
 * is also the most recent time you did the exercise. Otherwise the newer session
 * (from another routine) is the better starting point.
 */
export function effectiveSuggestion(sug: Suggestion, routineLast: SetLog[] | undefined, latest: Session | undefined): Suggestion {
  if (sug.kind !== 'increase' && sug.kind !== 'decrease') return sug;
  if (latest && routineLast?.[0] && latest.workoutId !== routineLast[0].workoutId) return { kind: 'none' };
  return sug;
}

/**
 * Values pre-filled into a set row (tap ✓ to accept them). Order of preference:
 * 1. what you just did earlier in this workout,
 * 2. a progression change (increase / reduce),
 * 3. the same set from the last time you did this exercise, in any routine.
 */
export function prefill(
  ex: Exercise,
  it: RoutineItem,
  round: number,
  sug: Suggestion,
  latest: Session | undefined,
  earlier: SetLog | undefined,
): SetValues {
  const last = latest?.sets ?? [];
  const same = last.find((s) => s.round === round) ?? last[last.length - 1];
  if (ex.type === 'duration') {
    return {
      seconds: earlier?.seconds ?? same?.seconds ?? it.durationSec ?? null,
      secondsR: earlier?.secondsR ?? same?.secondsR ?? it.durationSec ?? null,
    };
  }
  const changed = sug.kind === 'increase' || sug.kind === 'decrease';
  const weight = earlier?.weight ?? (changed ? sug.weight : same?.weight) ?? null;
  const reps =
    sug.kind === 'increase' ? it.repMin ?? null : earlier?.reps ?? last.find((s) => s.round === round)?.reps ?? null;
  return { weight, reps };
}
