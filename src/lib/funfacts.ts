/** Playful comparisons for the Settings "Fun facts" card. Weights are rough, well-known figures (lbs). */
import { fmtWeight } from './units';
import type { Unit } from '../types';

export interface Totals {
  workouts: number;
  totalVolume: number; // lbs, working sets, all time
  lastVolume: number; // lbs, most recent workout
  sets: number;
  reps: number;
  trainingSec: number; // time spent in workouts
  holdSec: number; // time spent holding planks etc.
  heaviest: number; // heaviest single working-set weight, lbs
}

export interface Fact {
  emoji: string;
  text: string;
}

const THINGS: { lbs: number; one: string; many: string; emoji: string }[] = [
  { lbs: 925_000, one: 'International Space Station', many: 'International Space Stations', emoji: '🛰️' },
  { lbs: 450_000, one: 'Statue of Liberty', many: 'Statues of Liberty', emoji: '🗽' },
  { lbs: 160_000, one: 'house', many: 'houses', emoji: '🏠' },
  { lbs: 91_000, one: 'Boeing 737', many: 'Boeing 737s', emoji: '✈️' },
  { lbs: 25_000, one: 'school bus', many: 'school buses', emoji: '🚌' },
  { lbs: 13_000, one: 'African elephant', many: 'African elephants', emoji: '🐘' },
  { lbs: 4_400, one: 'Volvo XC90', many: 'Volvo XC90s', emoji: '🚙' },
  { lbs: 3_000, one: 'hippo', many: 'hippos', emoji: '🦛' },
  { lbs: 1_000, one: 'grand piano', many: 'grand pianos', emoji: '🎹' },
  { lbs: 600, one: 'grizzly bear', many: 'grizzly bears', emoji: '🐻' },
  { lbs: 150, one: 'giant panda', many: 'giant pandas', emoji: '🐼' },
  { lbs: 65, one: 'golden retriever', many: 'golden retrievers', emoji: '🐕' },
  { lbs: 15, one: 'Thanksgiving turkey', many: 'Thanksgiving turkeys', emoji: '🦃' },
];

const fmt = (n: number) => (n >= 10 ? Math.round(n).toLocaleString() : String(Math.round(n * 10) / 10));

/** "1 floor", "2.7 floors" */
const plural = (n: number, one: string, many: string) => `${fmt(n)} ${fmt(n) === '1' ? one : many}`;

/** "2.3 houses", using the biggest thing you've lifted at least one of. */
export function compare(lbs: number): { emoji: string; label: string } {
  const thing = THINGS.find((t) => lbs >= t.lbs) ?? THINGS[THINGS.length - 1];
  const n = lbs / thing.lbs;
  if (n < 0.95 && thing === THINGS[THINGS.length - 1]) return { emoji: thing.emoji, label: `part of a ${thing.one}` };
  if (Math.abs(n - 1) < 0.05) return { emoji: thing.emoji, label: `${/^[AEIOU]/i.test(thing.one) ? 'an' : 'a'} ${thing.one}` };
  return { emoji: thing.emoji, label: `${fmt(n)} ${thing.many}` };
}

export function funFacts(t: Totals, unit: Unit = 'lbs'): Fact[] {
  if (!t.workouts) return [];
  const facts: Fact[] = [];
  const total = compare(t.totalVolume);
  facts.push({ emoji: total.emoji, text: `Since day one you've moved the weight of ${total.label}.` });
  if (t.lastVolume && t.workouts > 1) {
    const last = compare(t.lastVolume);
    facts.push({ emoji: last.emoji, text: `Your last workout alone lifted ${last.label}.` });
  }
  if (t.heaviest) {
    const top = compare(t.heaviest);
    facts.push({ emoji: '🏋️', text: `Heaviest set: ${fmtWeight(t.heaviest, unit)} ${unit} — about ${top.label}.` });
  }
  if (t.reps) {
    const floors = t.reps / 16; // ~16 stair steps per floor
    facts.push({ emoji: '🧗', text: `${plural(t.reps, 'rep', 'reps')} — like climbing ${plural(floors, 'floor', 'floors')}, one step per rep.` });
  }
  if (t.trainingSec >= 60) {
    const episodes = t.trainingSec / (22 * 60);
    facts.push({ emoji: '📺', text: `${plural(t.trainingSec / 3600, 'hour', 'hours')} training — ${plural(episodes, 'sitcom episode', 'sitcom episodes')} you didn't watch.` });
  }
  if (t.holdSec >= 30) {
    const popcorn = t.holdSec / 150;
    facts.push({ emoji: '🍿', text: `${plural(t.holdSec / 60, 'minute', 'minutes')} holding — enough to microwave ${plural(popcorn, 'bag', 'bags')} of popcorn.` });
  }
  facts.push({ emoji: '✅', text: `${plural(t.workouts, 'workout', 'workouts')} and ${plural(t.sets, 'working set', 'working sets')} logged.` });
  return facts;
}
