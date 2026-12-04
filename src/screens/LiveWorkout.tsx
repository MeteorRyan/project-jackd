import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { IconCheck, IconMusic, IconPlus, IconSwap } from '../components/Icons';
import RestTimer from '../components/RestTimer';
import SetRow, { type SetValues } from '../components/SetRow';
import { useExercises, useNow, useSettings, useUnit, useWakeLock } from '../hooks';
import { db } from '../lib/db';
import { youtubeMusicUrl } from '../lib/music';
import { splitName } from '../lib/names';
import { effectiveSuggestion, prefill, type Session } from '../lib/prefill';
import { suggest, type Suggestion } from '../lib/progression';
import { buildSlots, roundsFor, slotKey, type Slot } from '../lib/sequence';
import { fmtDuration, fmtMinutes, fmtVolume, fmtWeight } from '../lib/units';
import { notifyRestOver } from '../lib/notify';
import { discardWorkout, finishWorkout, getActiveWorkout, latestSessions, routineHistory } from '../lib/workouts';
import type { Exercise, Group, Routine, RoutineItem, SetLog, Workout, WorkoutSummary } from '../types';

export default function LiveWorkout() {
  const nav = useNavigate();
  const unit = useUnit();
  const settings = useSettings();
  const exMap = useExercises();
  const w = useLiveQuery(async () => (await getActiveWorkout()) ?? null);
  const sets = useLiveQuery(
    () => (w ? db.sets.where('workoutId').equals(w.id!).toArray() : Promise.resolve([] as SetLog[])),
    [w?.id],
    [] as SetLog[],
  );
  const [hist, setHist] = useState<Map<string, SetLog[][]>>(new Map());
  const [latest, setLatest] = useState<Map<string, Session>>(new Map());
  const [summary, setSummary] = useState<{ s: WorkoutSummary; name: string } | null>(null);
  const [finishing, setFinishing] = useState(false);
  const now = useNow(1000);
  useWakeLock();

  useEffect(() => {
    if (w?.routineId) routineHistory(w.routineId).then(setHist);
  }, [w?.routineId]);

  // The last time you did each exercise, in any routine (re-loaded after a swap).
  const exKey = w ? w.routine.groups.flatMap((g) => g.items.map((i) => i.exerciseId)).join(',') : '';
  useEffect(() => {
    if (exKey) latestSessions(exKey.split(',')).then(setLatest);
  }, [exKey]);

  // Buzz via a notification if the rest ends while the phone is locked or the app is in the background.
  const restEndsAt = w?.restEndsAt ?? null;
  useEffect(() => {
    if (!restEndsAt) return;
    const ms = restEndsAt - Date.now();
    if (ms <= 0) return;
    const t = setTimeout(notifyRestOver, ms);
    return () => clearTimeout(t);
  }, [restEndsAt]);

  const slots = useMemo(() => (w ? buildSlots(w.routine, w.rounds, w.split) : []), [w]);
  const logged = useMemo(() => {
    const m = new Map<string, SetLog>();
    for (const s of sets) m.set(s.warmup ? `W|${s.group}|${s.exerciseId}|${s.round}` : slotKey(s.group, s.exerciseId, s.round), s);
    return m;
  }, [sets]);
  const next = slots.find((s) => !logged.has(slotKey(s.group, s.exerciseId, s.round)));
  const nextId = next ? rowId(next.group, next.exerciseId, next.round) : '';

  const allDone = slots.length > 0 && !next;
  useEffect(() => {
    if (nextId) document.getElementById(nextId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    else if (allDone) document.querySelector('.workout-end')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [nextId, allDone]);

  const clearRest = useCallback(() => {
    if (w?.id) db.workouts.update(w.id, { restEndsAt: null });
  }, [w?.id]);

  if (summary) return <Summary {...summary} unit={unit} onDone={() => nav('/', { replace: true })} />;
  if (w === undefined || finishing) return null;
  if (w === null) return <Navigate to="/" replace />;

  const id = w.id!;
  const increments = settings?.program.increments ?? { upper: { min: 2.5, max: 5 }, lower: { min: 5, max: 10 } };
  const doneCount = slots.filter((s) => logged.has(slotKey(s.group, s.exerciseId, s.round))).length;
  const inWorkout = new Set(w.routine.groups.flatMap((g) => g.items.map((i) => i.exerciseId)));
  const swapOptions = (current: Exercise) =>
    [...exMap.values()]
      .filter((x) => x.id === current.id || !inWorkout.has(x.id))
      .sort((a, b) => Number(b.region === current.region) - Number(a.region === current.region) || a.name.localeCompare(b.name));
  const canShorten = w.routine.groups.some((g) => roundsFor(w.routine, w.rounds, g.label) > 2);

  /** The next set, with its pre-filled values, for the rest bar. */
  const nextUp = (() => {
    const it = next && w.routine.groups.find((x) => x.label === next.group)?.items[next.itemIndex];
    const ex = next && exMap.get(next.exerciseId);
    if (!next || !it || !ex) return undefined;
    const sessions = hist.get(ex.id) ?? [];
    const recent = latest.get(ex.id);
    const sug = effectiveSuggestion(suggest(ex, it, sessions, increments), sessions[0], recent);
    let earlier: SetLog | undefined;
    for (let r = next.round - 1; r >= 1 && !earlier; r--) earlier = logged.get(slotKey(next.group, ex.id, r));
    const v = prefill(ex, it, next.round, sug, recent, earlier);
    const detail =
      ex.type === 'duration' ? (v.seconds ? `${v.seconds}s` : '')
        : ex.type === 'reps_only' ? (v.reps != null ? `${v.reps} reps` : '')
        : v.weight != null ? `${fmtWeight(v.weight, unit)} × ${v.reps ?? '?'}` : '';
    return { tag: `${next.group}${next.itemIndex + 1}`, name: ex.name, detail };
  })();

  const update = (patch: Partial<Workout>) => db.workouts.update(id, patch);
  const musicUrl = youtubeMusicUrl();

  /** Never hide rounds that already have logged sets. */
  const minRounds = (label: string) =>
    Math.max(1, ...sets.filter((s) => s.group === label && !s.warmup).map((s) => s.round));

  const unlog = async (l: SetLog) => {
    const latest = sets.reduce((m, s) => Math.max(m, s.completedAt), 0);
    await db.sets.delete(l.id!);
    if (l.completedAt === latest && w.restEndsAt && w.restEndsAt > Date.now()) clearRest();
  };

  const log = async (slot: Slot | null, g: Group, exId: string, round: number, warmup: boolean, v: SetValues) => {
    await db.sets.add({
      workoutId: id, routineId: w.routineId, exerciseId: exId, group: g.label, round, warmup,
      weight: v.weight ?? null, reps: v.reps ?? null, seconds: v.seconds ?? null, secondsR: v.secondsR ?? null,
      completedAt: Date.now(),
    });
    if (slot && slot.restAfter > 0) update({ restEndsAt: Date.now() + slot.restAfter * 1000, restTotalSec: slot.restAfter });
  };

  const finish = async () => {
    if (!sets.length) {
      if (confirm('Nothing logged yet. Discard this workout?')) await discard(true);
      return;
    }
    const left = slots.length - doneCount;
    if (left > 0 && !confirm(`${left} set${left > 1 ? 's' : ''} not logged. Finish anyway?`)) return;
    setFinishing(true);
    const s = await finishWorkout(id);
    if (s) setSummary({ s, name: w.routine.name });
    else setFinishing(false);
  };

  const discard = async (skipConfirm = false) => {
    if (!skipConfirm && !confirm('Discard this workout? Logged sets will be deleted.')) return;
    await discardWorkout(id);
    nav('/', { replace: true });
  };

  /** Swap an exercise for this workout only (e.g. the machine is taken). */
  const swap = (gi: number, ii: number, exerciseId: string) => {
    const routine: Routine = structuredClone(w.routine);
    const item = routine.groups[gi].items[ii];
    const nextEx = exMap.get(exerciseId);
    item.exerciseId = exerciseId;
    if (nextEx?.type === 'duration') item.durationSec ??= 30;
    else if (item.repMin == null || item.repMax == null) Object.assign(item, { repMin: 8, repMax: 12 });
    update({ routine });
  };

  const shortenAll = () => {
    const rounds: Record<string, number> = {};
    for (const g of w.routine.groups) rounds[g.label] = Math.max(minRounds(g.label), Math.min(2, g.rounds));
    update({ rounds });
  };

  return (
    <div className="workout">
      <header className="workout-bar">
        <div className="bar-left">
          <button className="btn btn-text danger" onClick={() => discard()}>Discard</button>
          <a className="icon-btn music-btn" href={musicUrl} target={musicUrl.startsWith('intent:') ? undefined : '_blank'}
            rel="noopener noreferrer" aria-label="Open YouTube Music">
            <IconMusic />
          </a>
        </div>
        <div className="workout-clock">{fmtDuration((now - w.startedAt) / 1000)}</div>
        <button className="btn btn-primary btn-sm bar-right" onClick={finish}>Finish</button>
      </header>

      <main className="screen workout-body">
        <div className="workout-titles">
          <h1 className="workout-title">{splitName(w.routine.name)[0]}</h1>
          {splitName(w.routine.name)[1] && <p className="workout-sub">{splitName(w.routine.name)[1]}</p>}
        </div>
        <div className="progress">
          <div className="progress-fill" style={{ width: `${slots.length ? (doneCount / slots.length) * 100 : 0}%` }} />
        </div>
        <div className="workout-meta">
          <span><b>{doneCount}</b> of {slots.length} sets</span>
          {canShorten && (
            <button className="link" onClick={shortenAll}>Short on time? 2 rounds</button>
          )}
        </div>

        {w.routine.groups.map((g, gi) => {
          const R = roundsFor(w.routine, w.rounds, g.label);
          const split = !!w.split[g.label];
          return (
            <section key={g.label} className="group">
              <div className="group-head">
                <span className="group-label">{g.label}</span>
                <span className="group-rest">Rest {fmtDuration(g.restSec)}</span>
                {g.items.length > 1 && (
                  <button className={`chip ${split ? 'on' : ''}`} onClick={() => update({ split: { ...w.split, [g.label]: !split } })}>
                    <IconSwap /> {split ? 'Straight' : 'Superset'}
                  </button>
                )}
                <div className="stepper" aria-label="Rounds">
                  <button onClick={() => update({ rounds: { ...w.rounds, [g.label]: Math.max(minRounds(g.label), R - 1) } })}
                    disabled={R <= minRounds(g.label)} aria-label="Fewer rounds">−</button>
                  <span>{R}×</span>
                  <button onClick={() => update({ rounds: { ...w.rounds, [g.label]: Math.min(8, R + 1) } })} aria-label="More rounds">+</button>
                </div>
              </div>

              {g.items.map((it, i) => {
                const ex = exMap.get(it.exerciseId);
                if (!ex) return null;
                const sessions = hist.get(it.exerciseId) ?? [];
                const recent = latest.get(it.exerciseId);
                const sug = effectiveSuggestion(suggest(ex, it, sessions, increments), sessions[0], recent);
                const hasLogged = sets.some((s) => s.group === g.label && s.exerciseId === it.exerciseId);
                const wkey = `${g.label}|${it.exerciseId}`;
                const nWarm = w.warmups[wkey] ?? 0;
                return (
                  <div key={it.exerciseId + i} className="exercise">
                    <div className="exercise-head">
                      <div className="exercise-title">
                        <Link to={`/exercise/${ex.id}`} className="exercise-name"
                          onClick={(e) => document.body.dataset.holding && e.preventDefault()}>
                          <span className="exercise-tag">{g.label}{i + 1}</span>
                          {ex.name}
                        </Link>
                        {!hasLogged && (
                          <label className="swap" aria-label={`Swap ${ex.name}`}>
                            <IconSwap /> Swap
                            <select value={ex.id} onChange={(e) => swap(gi, i, e.target.value)}>
                              {swapOptions(ex).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                            </select>
                          </label>
                        )}
                      </div>
                      <div className="exercise-sub">
                        <span>{target(it, ex)}</span>
                        <Badge s={sug} unit={unit} />
                      </div>
                    </div>
                    <div className="set-head">
                      <span>Set</span><span>{ex.type === 'duration' ? 'Timer' : 'Last'}</span>
                      <span>{ex.type === 'duration' ? (ex.perSide || it.perSide ? 'Left' : 'Sec') : ex.type === 'reps_only' ? `+${unit}` : unit}</span>
                      <span>{ex.type === 'duration' ? (ex.perSide || it.perSide ? 'Right' : '') : 'Reps'}</span>
                      <span />
                    </div>
                    {Array.from({ length: nWarm }, (_, k) => {
                      const key = `W|${g.label}|${it.exerciseId}|${k + 1}`;
                      const l = logged.get(key);
                      return (
                        <SetRow key={key} label="W" warmup type={ex.type} perSide={ex.perSide || it.perSide}
                          unit={unit} placeholder={{}} logged={l}
                          onCheck={(v) => log(null, g, it.exerciseId, k + 1, true, v)}
                          onUncheck={() => l && unlog(l)}
                          onEdit={(v) => l && db.sets.update(l.id!, v)} />
                      );
                    })}
                    {Array.from({ length: R }, (_, k) => {
                      const round = k + 1;
                      const key = slotKey(g.label, it.exerciseId, round);
                      const l = logged.get(key);
                      const slot = slots.find((s) => s.group === g.label && s.exerciseId === it.exerciseId && s.round === round) ?? null;
                      const last = recent?.sets.find((s) => s.round === round);
                      let earlier: SetLog | undefined;
                      for (let r = round - 1; r >= 1 && !earlier; r--) earlier = logged.get(slotKey(g.label, it.exerciseId, r));
                      return (
                        <SetRow key={key} id={rowId(g.label, it.exerciseId, round)} label={String(round)}
                          type={ex.type} perSide={ex.perSide || it.perSide} unit={unit}
                          prev={last ? prevText(last, ex, unit) : undefined}
                          placeholder={prefill(ex, it, round, sug, recent, earlier)}
                          logged={l} isNext={!l && slot === next}
                          onCheck={(v) => log(slot, g, it.exerciseId, round, false, v)}
                          onUncheck={() => l && unlog(l)}
                          onEdit={(v) => l && db.sets.update(l.id!, v)} />
                      );
                    })}
                    <button className="add-warmup" onClick={() => update({ warmups: { ...w.warmups, [wkey]: nWarm + 1 } })}>
                      <IconPlus size={14} /> Warm-up set
                    </button>
                  </div>
                );
              })}
            </section>
          );
        })}
        <div className="workout-end">
          <button className="btn btn-primary btn-block" onClick={finish}>Finish workout</button>
        </div>
      </main>

      {w.restEndsAt && w.restEndsAt > Date.now() - 1000 && (
        <RestTimer
          endsAt={w.restEndsAt}
          total={w.restTotalSec ?? 0}
          next={nextUp}
          onAdd={(s) => update({ restEndsAt: (w.restEndsAt ?? Date.now()) + s * 1000, restTotalSec: (w.restTotalSec ?? 0) + s })}
          onDone={clearRest}
        />
      )}
    </div>
  );
}

const rowId = (g: string, ex: string, r: number) => `set-${g}-${ex}-${r}`;

function target(it: RoutineItem, ex: Exercise) {
  if (ex.type === 'duration') return `${it.durationSec ?? 30}s${ex.perSide || it.perSide ? ' each side' : ''}`;
  if (it.repMin != null && it.repMax != null) return `${it.repMin}–${it.repMax} reps`;
  return '';
}

function prevText(s: SetLog, ex: Exercise, unit: 'lbs' | 'kg') {
  if (ex.type === 'duration') return s.secondsR != null ? `${s.seconds}s / ${s.secondsR}s` : `${s.seconds}s`;
  if (ex.type === 'reps_only') return s.weight ? `+${fmtWeight(s.weight, unit)} × ${s.reps}` : `${s.reps}`;
  return `${fmtWeight(s.weight, unit)} × ${s.reps}`;
}

function Badge({ s, unit }: { s: Suggestion; unit: 'lbs' | 'kg' }) {
  if (s.kind === 'increase') return <span className="badge up">↑ Increase to {fmtWeight(s.weight, unit)} {unit}</span>;
  if (s.kind === 'decrease') return <span className="badge down">↓ Reduce to {fmtWeight(s.weight, unit)} {unit}</span>;
  if (s.kind === 'keep') return <span className="badge keep">Add reps</span>;
  return null;
}

function Summary({ s, name, unit, onDone }: { s: WorkoutSummary; name: string; unit: 'lbs' | 'kg'; onDone: () => void }) {
  return (
    <main className="screen summary">
      <div className="summary-check"><IconCheck size={40} /></div>
      <h1>Workout complete</h1>
      <p className="muted">{name}</p>
      <div className="stats">
        <div><b>{fmtMinutes(s.durationSec)}</b><span>Duration</span></div>
        <div><b>{s.workingSets}</b><span>Sets</span></div>
        <div><b>{fmtVolume(s.volume, unit)}</b><span>{unit} volume</span></div>
      </div>
      {s.prs.length > 0 && (
        <div className="card card-accent prs">
          <h2 className="accent-title">New records</h2>
          {s.prs.map((p) => <div key={p} className="pr">🏆 {p}</div>)}
        </div>
      )}
      <button className="btn btn-primary btn-block" onClick={onDone}>Done</button>
    </main>
  );
}
