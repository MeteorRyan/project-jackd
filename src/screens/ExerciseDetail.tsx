import Dexie from 'dexie';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams } from 'react-router-dom';
import { IconBack } from '../components/Icons';
import LineChart from '../components/LineChart';
import { useUnit } from '../hooks';
import { db } from '../lib/db';
import { bestSet, e1rm, working } from '../lib/stats';
import { fmtWeight, toUnit } from '../lib/units';
import type { SetLog } from '../types';

export default function ExerciseDetail() {
  const id = useParams().id!;
  const nav = useNavigate();
  const unit = useUnit();
  const ex = useLiveQuery(() => db.exercises.get(id), [id]);
  const data = useLiveQuery(async () => {
    const sets = await db.sets.where('[exerciseId+completedAt]').between([id, Dexie.minKey], [id, Dexie.maxKey]).toArray();
    const ids = [...new Set(sets.map((s) => s.workoutId))];
    const ws = (await db.workouts.bulkGet(ids)).filter((w) => w?.status === 'done');
    const done = new Set(ws.map((w) => w!.id));
    return { sets: sets.filter((s) => done.has(s.workoutId)), workouts: ws.map((w) => w!) };
  }, [id]);

  if (!ex || !data) return null;
  const sets = working(data.sets);
  const timed = ex.type === 'duration';
  const sessions = data.workouts
    .map((w) => ({ w, sets: sets.filter((s) => s.workoutId === w.id).sort((a, b) => a.round - b.round) }))
    .filter((s) => s.sets.length)
    .sort((a, b) => a.w.startedAt - b.w.startedAt);

  const metric = (s: SetLog) => (timed ? s.seconds ?? 0 : ex.type === 'reps_only' ? s.reps ?? 0 : s.weight ?? 0);
  const points = sessions.map(({ w, sets }) => ({ x: w.startedAt, y: Math.max(...sets.map(metric)) }));
  const best = bestSet(sets);
  const bestReps = Math.max(0, ...sets.map((s) => s.reps ?? 0));
  const bestSec = Math.max(0, ...sets.map((s) => Math.max(s.seconds ?? 0, s.secondsR ?? 0)));

  const fmt = (s: SetLog) =>
    timed ? (s.secondsR != null ? `${s.seconds}s/${s.secondsR}s` : `${s.seconds}s`)
      : ex.type === 'reps_only' ? (s.weight ? `+${fmtWeight(s.weight, unit)}×${s.reps}` : `${s.reps}`)
      : `${fmtWeight(s.weight, unit)}×${s.reps}`;

  return (
    <main className="screen">
      <header className="sub-head">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label="Back"><IconBack /></button>
        <div>
          <h1>{ex.name}</h1>
          <p className="muted cap">{ex.muscles.join(', ').replace(/_/g, ' ')} · {ex.equipment}</p>
        </div>
      </header>

      <div className="stats">
        {ex.type === 'weight_reps' ? (
          <>
            <div><b>{best ? `${fmtWeight(best.weight, unit)}×${best.reps}` : '—'}</b><span>Best set</span></div>
            <div><b>{best ? fmtWeight(e1rm(best.weight!, best.reps!), unit) : '—'}</b><span>Est. 1RM ({unit})</span></div>
          </>
        ) : timed ? (
          <div><b>{bestSec ? `${bestSec}s` : '—'}</b><span>Longest hold</span></div>
        ) : (
          <div><b>{bestReps || '—'}</b><span>Most reps</span></div>
        )}
        <div><b>{sessions.length}</b><span>Sessions</span></div>
      </div>

      <section className="card">
        <h2 className="card-title">{timed ? 'Longest hold' : ex.type === 'reps_only' ? 'Most reps' : `Top working weight (${unit})`}</h2>
        <LineChart points={points} format={(y) => (ex.type === 'weight_reps' ? String(Math.round(toUnit(y, unit))) : String(Math.round(y)))} />
      </section>

      <h2 className="section-title">Recent sessions</h2>
      {sessions.length === 0 && <p className="empty">No sessions yet.</p>}
      <div className="list">
        {[...sessions].reverse().slice(0, 12).map(({ w, sets }) => (
          <div key={w.id} className="list-row static">
            <span>
              <span className="row-title">{w.routine.name}</span>
              <span className="row-sub">{new Date(w.startedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
            </span>
            <span className="row-sets">{sets.map(fmt).join('  ')}</span>
          </div>
        ))}
      </div>
    </main>
  );
}
