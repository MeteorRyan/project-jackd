import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { IconBack, IconTrash } from '../components/Icons';
import SetRow, { type SetValues } from '../components/SetRow';
import { useExercises, useUnit } from '../hooks';
import { db } from '../lib/db';
import { fmtMinutes, fmtVolume } from '../lib/units';
import { discardWorkout, refreshSummary } from '../lib/workouts';
import type { SetLog } from '../types';

export default function HistoryDetail() {
  const id = Number(useParams().id);
  const nav = useNavigate();
  const unit = useUnit();
  const exMap = useExercises();
  const w = useLiveQuery(() => db.workouts.get(id), [id]);
  const sets = useLiveQuery(() => db.sets.where('workoutId').equals(id).sortBy('completedAt'), [id], [] as SetLog[]);

  if (!w) return null;

  const order: string[] = [];
  for (const g of w.routine.groups) for (const it of g.items) order.push(`${g.label}|${it.exerciseId}`);
  for (const s of sets) if (!order.includes(`${s.group}|${s.exerciseId}`)) order.push(`${s.group}|${s.exerciseId}`);

  const edit = async (s: SetLog, v: SetValues) => {
    await db.sets.update(s.id!, v);
    await refreshSummary(id);
  };
  const remove = async (s: SetLog) => {
    if (!confirm('Delete this set?')) return;
    await db.sets.delete(s.id!);
    await refreshSummary(id);
  };
  const del = async () => {
    if (!confirm('Delete this workout permanently?')) return;
    await discardWorkout(id);
    nav('/history', { replace: true });
  };

  return (
    <main className="screen">
      <header className="sub-head">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label="Back"><IconBack /></button>
        <div>
          <h1>{w.routine.name}</h1>
          <p className="muted">
            {new Date(w.startedAt).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
          </p>
        </div>
      </header>

      <div className="stats">
        <div><b>{fmtMinutes(w.summary?.durationSec ?? 0)}</b><span>Duration</span></div>
        <div><b>{w.summary?.workingSets ?? 0}</b><span>Sets</span></div>
        <div><b>{fmtVolume(w.summary?.volume ?? 0, unit)}</b><span>{unit} volume</span></div>
      </div>

      {order.map((k) => {
        const [group, exId] = k.split('|');
        const ex = exMap.get(exId);
        const mine = sets.filter((s) => s.group === group && s.exerciseId === exId)
          .sort((a, b) => Number(b.warmup) - Number(a.warmup) || a.round - b.round);
        if (!ex || !mine.length) return null;
        return (
          <section key={k} className="exercise card">
            <Link to={`/exercise/${ex.id}`} className="exercise-name"><span className="exercise-tag">{group}</span>{ex.name}</Link>
            <div className="set-head compact">
              <span>Set</span>
              <span>{ex.type === 'duration' ? (ex.perSide ? 'Left' : 'Sec') : ex.type === 'reps_only' ? `+${unit}` : unit}</span>
              <span>{ex.type === 'duration' ? (ex.perSide ? 'Right' : '') : 'Reps'}</span>
              <span />
            </div>
            {mine.map((s) => (
              <SetRow key={`${s.id}-${s.weight}-${s.reps}-${s.seconds}-${s.secondsR}`} label={s.warmup ? 'W' : String(s.round)} warmup={s.warmup}
                type={ex.type} perSide={ex.perSide} unit={unit} placeholder={{}} logged={s} mode="edit"
                onCheck={() => {}} onUncheck={() => remove(s)} onEdit={(v) => edit(s, v)} />
            ))}
          </section>
        );
      })}

      <button className="btn btn-text danger btn-block" onClick={del}><IconTrash /> Delete workout</button>
    </main>
  );
}
