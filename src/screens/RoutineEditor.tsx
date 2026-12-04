import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams } from 'react-router-dom';
import { IconBack, IconClose, IconPlus } from '../components/Icons';
import { useExercises } from '../hooks';
import { db } from '../lib/db';
import type { Group, Routine, RoutineItem } from '../types';

const LABELS = 'ABCDEFGH';

export default function RoutineEditor() {
  const id = useParams().id!;
  const nav = useNavigate();
  const exMap = useExercises();
  const r = useLiveQuery(() => db.routines.get(id), [id]);
  if (!r) return null;

  const exercises = [...exMap.values()].sort((a, b) => a.name.localeCompare(b.name));
  const save = (next: Routine) =>
    db.routines.put({ ...next, groups: next.groups.map((g, i) => ({ ...g, label: LABELS[i] })) });
  const setGroup = (gi: number, patch: Partial<Group>) =>
    save({ ...r, groups: r.groups.map((g, i) => (i === gi ? { ...g, ...patch } : g)) });
  const setItem = (gi: number, ii: number, patch: Partial<RoutineItem>) =>
    setGroup(gi, { items: r.groups[gi].items.map((it, i) => (i === ii ? { ...it, ...patch } : it)) });
  const num = (v: string) => Math.max(0, parseInt(v, 10) || 0);

  return (
    <main className="screen">
      <header className="sub-head">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label="Back"><IconBack /></button>
        <input className="title-input" value={r.name} onChange={(e) => save({ ...r, name: e.target.value })} aria-label="Routine name" />
      </header>
      <p className="hint">Changes save automatically and apply to your next workout.</p>

      {r.groups.map((g, gi) => (
        <section key={gi} className="card editor-group">
          <div className="editor-row">
            <span className="group-label">{LABELS[gi]}</span>
            <label className="field">Rounds
              <input inputMode="numeric" value={g.rounds} onChange={(e) => setGroup(gi, { rounds: Math.max(1, num(e.target.value)) })} />
            </label>
            <label className="field">Rest (s)
              <input inputMode="numeric" value={g.restSec} onChange={(e) => setGroup(gi, { restSec: num(e.target.value) })} />
            </label>
            <button className="icon-btn" aria-label="Remove group"
              onClick={() => confirm(`Remove group ${LABELS[gi]}?`) && save({ ...r, groups: r.groups.filter((_, i) => i !== gi) })}>
              <IconClose />
            </button>
          </div>

          {g.items.map((it, ii) => {
            const ex = exMap.get(it.exerciseId);
            return (
              <div key={ii} className="editor-item">
                <select value={it.exerciseId} onChange={(e) => setItem(gi, ii, { exerciseId: e.target.value })}>
                  {exercises.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
                {ex?.type === 'duration' ? (
                  <label className="field">Sec
                    <input inputMode="numeric" value={it.durationSec ?? 30} onChange={(e) => setItem(gi, ii, { durationSec: num(e.target.value) })} />
                  </label>
                ) : (
                  <>
                    <label className="field">Min
                      <input inputMode="numeric" value={it.repMin ?? ''} onChange={(e) => setItem(gi, ii, { repMin: num(e.target.value) })} />
                    </label>
                    <label className="field">Max
                      <input inputMode="numeric" value={it.repMax ?? ''} onChange={(e) => setItem(gi, ii, { repMax: num(e.target.value) })} />
                    </label>
                  </>
                )}
                <button className="icon-btn" aria-label="Remove exercise"
                  onClick={() => setGroup(gi, { items: g.items.filter((_, i) => i !== ii) })}>
                  <IconClose size={18} />
                </button>
              </div>
            );
          })}
          <button className="add-warmup"
            onClick={() => setGroup(gi, { items: [...g.items, { exerciseId: exercises[0]?.id ?? '', repMin: 8, repMax: 12 }] })}>
            <IconPlus size={14} /> Add exercise
          </button>
        </section>
      ))}

      {r.groups.length < LABELS.length && (
        <button className="btn btn-ghost btn-block"
          onClick={() => save({ ...r, groups: [...r.groups, { label: '', rounds: 3, restSec: 60, items: [] }] })}>
          <IconPlus /> Add group
        </button>
      )}
    </main>
  );
}
