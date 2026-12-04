import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { IconBack, IconChevron } from '../components/Icons';
import { useExercises } from '../hooks';
import { db } from '../lib/db';
import { weekStart } from '../lib/stats';

const DAY = 86_400_000;
const ORDER = ['chest', 'back', 'front_delts', 'lateral_delts', 'rear_delts', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core'];

export default function Volume() {
  const exMap = useExercises();
  const [offset, setOffset] = useState(0);
  const start = weekStart(Date.now()) - offset * 7 * DAY;
  const end = start + 7 * DAY;

  const data = useLiveQuery(async () => {
    const ws = await db.workouts.where('startedAt').between(start, end).filter((w) => w.status === 'done').toArray();
    const kind = new Map(ws.map((w) => [w.id!, w.kind]));
    const sets = await db.sets.where('workoutId').anyOf([...kind.keys()]).filter((s) => !s.warmup).toArray();
    return sets.map((s) => ({ exerciseId: s.exerciseId, optional: kind.get(s.workoutId) === 'optional' }));
  }, [start], []);

  const muscles = new Set<string>();
  for (const e of exMap.values()) e.muscles.forEach((m) => muscles.add(m));
  const list = [...muscles].sort((a, b) => idx(a) - idx(b));
  const counts = new Map(list.map((m) => [m, { main: 0, opt: 0 }]));
  for (const s of data) {
    for (const m of exMap.get(s.exerciseId)?.muscles ?? []) {
      const c = counts.get(m);
      if (c) s.optional ? c.opt++ : c.main++;
    }
  }
  const max = Math.max(10, ...[...counts.values()].map((c) => c.main + c.opt));
  const label = offset === 0 ? 'This week' : offset === 1 ? 'Last week' : fmtRange(start, end - DAY);

  return (
    <main className="screen">
      <header className="page-head"><h1>Weekly volume</h1></header>
      <div className="week-nav">
        <button className="icon-btn" onClick={() => setOffset(offset + 1)} aria-label="Previous week"><IconBack /></button>
        <span>{label}</span>
        <button className="icon-btn" onClick={() => setOffset(Math.max(0, offset - 1))} disabled={offset === 0} aria-label="Next week"><IconChevron size={24} /></button>
      </div>
      <section className="card">
        <p className="hint">Working sets per muscle. <span className="key-opt" /> from the optional workout.</p>
        <div className="bars">
          {list.map((m) => {
            const c = counts.get(m)!;
            return (
              <div key={m} className="bar-row">
                <span className="bar-name cap">{m.replace(/_/g, ' ')}</span>
                <span className="bar-track">
                  <span className="bar-main" style={{ width: `${(c.main / max) * 100}%` }} />
                  <span className="bar-opt" style={{ width: `${(c.opt / max) * 100}%` }} />
                </span>
                <span className="bar-num">{c.main + c.opt}</span>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}

const idx = (m: string) => (ORDER.indexOf(m) === -1 ? 99 : ORDER.indexOf(m));
const fmtRange = (a: number, b: number) =>
  `${new Date(a).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${new Date(b).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
