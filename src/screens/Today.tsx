import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate } from 'react-router-dom';
import { IconChevron } from '../components/Icons';
import { useNow, useSettings } from '../hooks';
import { db } from '../lib/db';
import { askNotificationPermission } from '../lib/notify';
import { workingSetTotal } from '../lib/sequence';
import { DAY_KEYS, todayKey, weekStart } from '../lib/stats';
import { fmtDuration } from '../lib/units';
import { getActiveWorkout, startWorkout } from '../lib/workouts';
import type { Routine } from '../types';

const DAY_LETTER = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY = 86_400_000;

export default function Today() {
  const nav = useNavigate();
  const settings = useSettings();
  const routines = useLiveQuery(() => db.routines.toArray(), [], []);
  const schedule = useLiveQuery(() => db.schedule.toArray(), [], []);
  const active = useLiveQuery(() => getActiveWorkout());
  const now = useNow(1000, !!active);
  const ws = weekStart(Date.now());
  const weekDone = useLiveQuery(
    () => db.workouts.where('startedAt').between(ws, ws + 7 * DAY).filter((w) => w.status === 'done').toArray(),
    [ws],
    [],
  );
  const doneCount = useLiveQuery(() => db.workouts.where('status').equals('done').count(), [], 0);

  const today = todayKey();
  const todayIdx = DAY_KEYS.indexOf(today);
  const slot = schedule.find((s) => s.day === today);
  const routine = routines.find((r) => r.id === slot?.routineId);

  const go = async (id: string) => {
    askNotificationPermission(); // lets the rest timer buzz while the phone is locked
    await startWorkout(id);
    nav('/workout');
  };

  const mandatory = weekDone.filter((w) => w.kind === 'mandatory').length;
  const optional = weekDone.filter((w) => w.kind === 'optional').length;
  const p = settings?.program;
  const backupDue =
    doneCount > 0 && (!settings?.lastBackupAt || Date.now() - settings.lastBackupAt > 14 * DAY);

  return (
    <main className="screen">
      <header className="page-head">
        <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</p>
        <h1>Today</h1>
      </header>

      {active ? (
        <button className="hero hero-active" onClick={() => nav('/workout')}>
          <span className="hero-tag">In progress · {fmtDuration((now - active.startedAt) / 1000)}</span>
          <span className="hero-title">{active.routine.name}</span>
          <span className="hero-cta">Resume workout</span>
        </button>
      ) : routine ? (
        <button className="hero" onClick={() => go(routine.id)}>
          <span className="hero-tag">{routine.optional ? 'Optional workout' : "Today's workout"}</span>
          <span className="hero-title">{routine.name}</span>
          <span className="hero-meta">
            {routine.estMinutes[0]}–{routine.estMinutes[1]} min · {workingSetTotal(routine)} working sets
          </span>
          <span className="hero-cta">Start</span>
        </button>
      ) : (
        <div className="hero hero-rest">
          <span className="hero-tag">Recovery day</span>
          <span className="hero-title">{slot?.label ?? 'Rest'}</span>
          <span className="hero-meta">Pick any routine below to train anyway.</span>
        </div>
      )}

      <section className="card week">
        <div className="week-strip">
          {DAY_KEYS.map((d, i) => {
            const s = schedule.find((x) => x.day === d);
            const done = weekDone.some((w) => (new Date(w.startedAt).getDay() + 6) % 7 === i);
            const state = done ? 'done' : !s?.routineId ? 'rest' : i < todayIdx ? (s.optional ? 'skipped' : 'missed') : 'upcoming';
            return (
              <div key={d} className={`day s-${state} ${i === todayIdx ? 'is-today' : ''}`}>
                <span className="day-letter">{DAY_LETTER[i]}</span>
                <span className="day-dot" />
              </div>
            );
          })}
        </div>
        <p className="week-count">
          Mandatory <b>{Math.min(mandatory, p?.mandatoryWorkoutsPerWeek ?? 4)}/{p?.mandatoryWorkoutsPerWeek ?? 4}</b>
          <span className="sep">·</span>
          Optional <b>{Math.min(optional, p?.optionalWorkoutsPerWeek ?? 1)}/{p?.optionalWorkoutsPerWeek ?? 1}</b>
        </p>
      </section>

      {backupDue && (
        <Link to="/settings" className="banner">
          Back up your workouts — it takes one tap. <IconChevron size={16} />
        </Link>
      )}

      {!active && (<>
      <h2 className="section-title">{routine ? 'Other routines' : 'Routines'}</h2>
      <div className="list">
        {routines
          .filter((r) => r.id !== routine?.id)
          .map((r: Routine) => (
            <button key={r.id} className="list-row" onClick={() => go(r.id)}>
              <span>
                <span className="row-title">{r.name}</span>
                <span className="row-sub">
                  {r.onDemand ? r.note ?? 'On demand' : dayName(r, schedule.find((s) => s.routineId === r.id)?.day)}
                  {' · '}
                  {r.estMinutes[0]}–{r.estMinutes[1]} min
                </span>
              </span>
              <IconChevron />
            </button>
          ))}
      </div>
      </>)}
    </main>
  );
}

function dayName(r: Routine, day?: string) {
  const d = day ?? r.day;
  const label = d ? d[0].toUpperCase() + d.slice(1) : 'Any day';
  return r.optional ? `${label} · optional` : label;
}
