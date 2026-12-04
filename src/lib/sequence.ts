import type { Routine } from '../types';

export interface Slot {
  group: string;
  itemIndex: number;
  exerciseId: string;
  round: number;
  /** Rest (seconds) to start once this set is checked. 0 = go straight to the next set. */
  restAfter: number;
}

export const slotKey = (group: string, exerciseId: string, round: number) => `${group}|${exerciseId}|${round}`;

export function roundsFor(routine: Routine, overrides: Record<string, number>, label: string) {
  return overrides[label] ?? routine.groups.find((g) => g.label === label)?.rounds ?? 3;
}

/**
 * Working-set order for a routine.
 * Superset: A1 r1 → A2 r1 → rest → A1 r2 → A2 r2 → rest …
 * Split:    A1 r1 → rest → A1 r2 → rest … → A2 r1 → rest …
 */
export function buildSlots(
  routine: Routine,
  rounds: Record<string, number>,
  split: Record<string, boolean>,
): Slot[] {
  const slots: Slot[] = [];
  for (const g of routine.groups) {
    const R = roundsFor(routine, rounds, g.label);
    const last = g.items.length - 1;
    if (split[g.label] || g.items.length === 1) {
      g.items.forEach((it, i) => {
        for (let r = 1; r <= R; r++)
          slots.push({ group: g.label, itemIndex: i, exerciseId: it.exerciseId, round: r, restAfter: g.restSec });
      });
    } else {
      for (let r = 1; r <= R; r++)
        g.items.forEach((it, i) =>
          slots.push({
            group: g.label,
            itemIndex: i,
            exerciseId: it.exerciseId,
            round: r,
            restAfter: i === last ? g.restSec : 0,
          }),
        );
    }
  }
  if (slots.length) slots[slots.length - 1].restAfter = 0;
  return slots;
}

export function workingSetTotal(routine: Routine, rounds: Record<string, number> = {}) {
  return routine.groups.reduce((n, g) => n + g.items.length * roundsFor(routine, rounds, g.label), 0);
}
