import Dexie from 'dexie';
import type { ProgramSettings, Routine, SetLog, Workout, WorkoutKind, WorkoutSummary } from '../types';
import { db } from './db';
import type { Totals } from './funfacts';
import { effectiveSuggestion, type Session } from './prefill';
import { suggest } from './progression';
import { bestE1rm, volume, working } from './stats';

export const getActiveWorkout = () => db.workouts.where('status').equals('active').first();

export function kindFor(routine: Routine): WorkoutKind {
  if (routine.optional) return 'optional';
  if (routine.onDemand) return 'extra';
  return 'mandatory';
}

/** Start a routine, or return the workout already in progress. */
export async function startWorkout(routineId: string): Promise<number> {
  const active = await getActiveWorkout();
  if (active) return active.id!;
  const routine = await db.routines.get(routineId);
  if (!routine) throw new Error(`Routine ${routineId} not found`);
  return db.workouts.add({
    routineId,
    routine: structuredClone(routine),
    kind: kindFor(routine),
    status: 'active',
    startedAt: Date.now(),
    rounds: {},
    split: {},
    warmups: {},
    restEndsAt: null,
  });
}

/** Working sets from the last `n` finished sessions of a routine, per exercise, most recent first. */
export async function routineHistory(routineId: string, n = 3): Promise<Map<string, SetLog[][]>> {
  const done = await db.workouts
    .where('[routineId+startedAt]')
    .between([routineId, Dexie.minKey], [routineId, Dexie.maxKey])
    .reverse()
    .filter((w) => w.status === 'done')
    .limit(n)
    .toArray();
  const out = new Map<string, SetLog[][]>();
  for (const w of done) {
    const sets = working(await db.sets.where('workoutId').equals(w.id!).toArray());
    const byEx = new Map<string, SetLog[]>();
    for (const s of sets) byEx.set(s.exerciseId, [...(byEx.get(s.exerciseId) ?? []), s]);
    for (const [ex, list] of byEx) {
      list.sort((a, b) => a.round - b.round);
      out.set(ex, [...(out.get(ex) ?? []), list]);
    }
  }
  return out;
}

/** The most recent finished session of each exercise, in any routine. */
export async function latestSessions(exerciseIds: string[]): Promise<Map<string, Session>> {
  const out = new Map<string, Session>();
  for (const exId of new Set(exerciseIds)) {
    const recent = await db.sets
      .where('[exerciseId+completedAt]')
      .between([exId, Dexie.minKey], [exId, Dexie.maxKey])
      .reverse()
      .filter((s) => !s.warmup)
      .limit(40)
      .toArray();
    const ids = [...new Set(recent.map((s) => s.workoutId))];
    const workouts = await db.workouts.bulkGet(ids);
    const w = workouts.find((x) => x?.status === 'done');
    if (!w) continue;
    out.set(exId, {
      workoutId: w.id!,
      routineId: w.routineId,
      startedAt: w.startedAt,
      sets: recent.filter((s) => s.workoutId === w.id).sort((a, b) => a.round - b.round),
    });
  }
  return out;
}

/** How many exercises in a routine are due a weight increase / reduction next time. */
export async function routineChanges(routine: Routine, increments: ProgramSettings['increments']) {
  const exIds = routine.groups.flatMap((g) => g.items.map((i) => i.exerciseId));
  const [hist, latest, exercises] = await Promise.all([
    routineHistory(routine.id),
    latestSessions(exIds),
    db.exercises.bulkGet(exIds),
  ]);
  let up = 0;
  let down = 0;
  routine.groups.flatMap((g) => g.items).forEach((it, i) => {
    const ex = exercises[i];
    if (!ex) return;
    const sessions = hist.get(ex.id) ?? [];
    const s = effectiveSuggestion(suggest(ex, it, sessions, increments), sessions[0], latest.get(ex.id));
    if (s.kind === 'increase') up++;
    if (s.kind === 'decrease') down++;
  });
  return { up, down };
}

/** All-time numbers for the fun facts card (finished workouts, working sets only). */
export async function allTimeTotals(): Promise<Totals> {
  const done = await db.workouts.where('status').equals('done').toArray();
  const ids = done.map((w) => w.id!);
  const sets = working(await db.sets.where('workoutId').anyOf(ids).toArray());
  const last = done.reduce<Workout | undefined>((a, w) => (!a || w.startedAt > a.startedAt ? w : a), undefined);
  return {
    workouts: done.length,
    totalVolume: volume(sets),
    lastVolume: last?.summary?.volume ?? 0,
    sets: sets.length,
    reps: sets.reduce((n, s) => n + (s.reps ?? 0), 0),
    trainingSec: done.reduce((n, w) => n + (w.summary?.durationSec ?? 0), 0),
    holdSec: sets.reduce((n, s) => n + (s.seconds ?? 0) + (s.secondsR ?? 0), 0),
    heaviest: Math.max(0, ...sets.map((s) => s.weight ?? 0)),
  };
}

export async function computeSummary(w: Workout, sets: SetLog[]): Promise<WorkoutSummary> {
  const prs: string[] = [];
  const exIds = [...new Set(working(sets).map((s) => s.exerciseId))];
  for (const exId of exIds) {
    const mine = sets.filter((s) => s.exerciseId === exId);
    const now = bestE1rm(mine);
    if (!now) continue;
    const before = await db.sets
      .where('[exerciseId+completedAt]')
      .between([exId, Dexie.minKey], [exId, w.startedAt])
      .toArray();
    const prior = bestE1rm(before.filter((s) => s.workoutId !== w.id));
    if (prior && now > prior + 0.01) {
      const ex = await db.exercises.get(exId);
      prs.push(ex?.name ?? exId);
    }
  }
  return {
    durationSec: Math.round(((w.finishedAt ?? Date.now()) - w.startedAt) / 1000),
    workingSets: working(sets).length,
    volume: volume(sets),
    prs,
  };
}

export async function finishWorkout(id: number) {
  const w = await db.workouts.get(id);
  if (!w) return;
  const finishedAt = Date.now();
  const sets = await db.sets.where('workoutId').equals(id).toArray();
  const summary = await computeSummary({ ...w, finishedAt }, sets);
  await db.workouts.update(id, { status: 'done', finishedAt, summary, restEndsAt: null });
  return summary;
}

export async function discardWorkout(id: number) {
  await db.transaction('rw', db.workouts, db.sets, async () => {
    await db.sets.where('workoutId').equals(id).delete();
    await db.workouts.delete(id);
  });
}

/** After editing a past workout, keep its totals right. */
export async function refreshSummary(id: number) {
  const w = await db.workouts.get(id);
  if (!w || w.status !== 'done') return;
  const sets = await db.sets.where('workoutId').equals(id).toArray();
  const summary = await computeSummary(w, sets);
  await db.workouts.update(id, { summary });
}
