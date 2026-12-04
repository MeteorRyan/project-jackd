import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { IconChevron } from '../components/Icons';
import { useUnit } from '../hooks';
import { db } from '../lib/db';
import { fmtMinutes, fmtVolume } from '../lib/units';

export default function History() {
  const unit = useUnit();
  const list = useLiveQuery(
    () => db.workouts.orderBy('startedAt').reverse().filter((w) => w.status === 'done').toArray(),
    [],
    [],
  );

  return (
    <main className="screen">
      <header className="page-head"><h1>History</h1></header>
      {list.length === 0 && <p className="empty">Finished workouts show up here.</p>}
      <div className="list">
        {list.map((w) => (
          <Link key={w.id} to={`/history/${w.id}`} className="list-row">
            <span>
              <span className="row-title">{w.routine.name}</span>
              <span className="row-sub">
                {new Date(w.startedAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                {' · '}{fmtMinutes(w.summary?.durationSec ?? 0)}
                {' · '}{w.summary?.workingSets ?? 0} {w.summary?.workingSets === 1 ? 'set' : 'sets'}
                {' · '}{fmtVolume(w.summary?.volume ?? 0, unit)} {unit}
                {w.kind === 'optional' && ' · optional'}
              </span>
            </span>
            <IconChevron />
          </Link>
        ))}
      </div>
    </main>
  );
}
