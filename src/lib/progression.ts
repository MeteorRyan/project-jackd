import type { Exercise, ProgramSettings, RoutineItem, SetLog } from '../types';

export type SuggestionKind = 'increase' | 'keep' | 'decrease' | 'none';

export interface Suggestion {
  kind: SuggestionKind;
  /** Weight (lbs) to pre-fill for every working set, when changing. */
  weight?: number;
}

const topWeight = (s: SetLog[]) => Math.max(0, ...s.map((x) => x.weight ?? 0));

/** At least half the working sets fell short of repMin. */
const missed = (s: SetLog[], repMin: number) =>
  s.length > 0 && s.filter((x) => (x.reps ?? 0) < repMin).length * 2 >= s.length;

/**
 * Double progression for one exercise in one routine.
 * `sessions`: working sets from previous sessions of this routine, most recent first.
 */
export function suggest(
  ex: Exercise,
  item: RoutineItem,
  sessions: SetLog[][],
  increments: ProgramSettings['increments'],
): Suggestion {
  if (ex.type !== 'weight_reps' || item.repMin == null || item.repMax == null) return { kind: 'none' };
  const [last, prev] = sessions;
  if (!last?.length) return { kind: 'none' };
  const top = topWeight(last);
  if (!top) return { kind: 'none' };
  const inc = increments[ex.region === 'lower' ? 'lower' : 'upper'].min;

  if (last.every((s) => (s.reps ?? 0) >= item.repMax!)) return { kind: 'increase', weight: top + inc };
  if (prev?.length && missed(last, item.repMin) && missed(prev, item.repMin))
    return { kind: 'decrease', weight: Math.max(0, top - inc) };
  return { kind: 'keep' };
}
