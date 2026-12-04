import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate } from 'react-router-dom';
import { IconArrow, IconCheck, IconChevron } from '../components/Icons';
import { useNow, useSettings } from '../hooks';
import { db } from '../lib/db';
import { splitName } from '../lib/names';
import { askNotificationPermission } from '../lib/notify';
import { workingSetTotal } from '../lib/sequence';
import { DAY_KEYS, todayKey, weekStart } from '../lib/stats';
import { fmtDuration } from '../lib/units';
import { getActiveWorkout, routineChanges, startWorkout } from '../lib/workouts';
import type { Routine } from '../types';

const DAY_LETTER = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY = 86_400_000;

export default function Today() {
  const nav = useNavigate();
  const settings = useSettings();
  const routines = useLiveQuery(() => db.routines.toArray(), [], []);
  const schedule = useLiveQuery(() => db.schedule.toArray(), [], []);
  // `?? null`: a live query that returns undefined keeps showing its last value, so a
  // discarded workout would linger as "Resume" until reload.
  const active = useLiveQuery(async () => (await getActiveWorkout()) ?? null);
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
  const changes = useLiveQuery(
    async () => (routine && settings ? routineChanges(routine, settings.program.increments) : null),
    [routine, settings?.program],
  );

  const go = async (id: string) => {
    askNotificationPermission(); // lets the rest timer buzz while the phone is locked
    await startWorkout(id);
    nav('/workout');
  };

  const mandatory = weekDone.filter((w) => w.kind === 'mandatory').length;
  const optional = weekDone.filter((w) => w.kind === 'optional').length;
  const mTarget = settings?.program.mandatoryWorkoutsPerWeek ?? 4;
  const oTarget = settings?.program.optionalWorkoutsPerWeek ?? 1;
  const backupDue = doneCount > 0 && (!settings?.lastBackupAt || Date.now() - settings.lastBackupAt > 14 * DAY);

  return (
    <main className="screen">
      <header className="page-head">
        <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <h1>Today</h1>
      </header>

      {active ? (
        <button className="hero hero-active" onClick={() => nav('/workout')}>
          <span className="hero-tag"><span className="pulse" /> In progress · {fmtDuration((now - active.startedAt) / 1000)}</span>
          <HeroTitle name={active.routine.name} />
          <span className="hero-cta">Resume <IconArrow /></span>
        </button>
      ) : routine ? (
        <button className="hero" onClick={() => go(routine.id)}>
          <span className="hero-tag">{routine.optional ? 'Optional workout' : "Today's workout"}</span>
          <HeroTitle name={routine.name} />
          <span className="hero-stats">
            <span><b>{routine.estMinutes[0]}–{routine.estMinutes[1]}</b> min</span>
            <span><b>{workingSetTotal(routine)}</b> sets</span>
          </span>
          {!!changes && (changes.up > 0 || changes.down > 0) && (
            <span className="hero-changes">
              {changes.up > 0 && <span className="up">↑ {changes.up} weight {changes.up === 1 ? 'increase' : 'increases'}</span>}
              {changes.down > 0 && <span className="down">↓ {changes.down} {changes.down === 1 ? 'reduction' : 'reductions'}</span>}
            </span>
          )}
          <span className="hero-cta">Start workout <IconArrow /></span>
        </button>
      ) : (
        <div className="hero hero-rest">
          <span className="hero-tag">Recovery day</span>
          <HeroTitle name={slot?.label ?? 'Rest'} />
          <span className="hero-note">Rest up — or pick any routine below to train anyway.</span>
        </div>
      )}

      <section className="card week">
        <div className="week-head">
          <h2>This week</h2>
          <span className="week-count">
            <b>{Math.min(mandatory, mTarget)}</b>/{mTarget} done
            {oTarget > 0 && <> · <b>{Math.min(optional, oTarget)}</b>/{oTarget} optional</>}
          </span>
        </div>
        <div className="week-strip">
          {DAY_KEYS.map((d, i) => {
            const s = schedule.find((x) => x.day === d);
            const done = weekDone.some((w) => (new Date(w.startedAt).getDay() + 6) % 7 === i);
            const state = done ? 'done' : !s?.routineId ? 'rest' : i < todayIdx ? (s.optional ? 'skipped' : 'missed') : 'upcoming';
            return (
              <div key={d} className={`day s-${state} ${i === todayIdx ? 'is-today' : ''}`}>
                <span className="day-letter">{DAY_LETTER[i]}</span>
                <span className="day-dot">{done && <IconCheck size={14} />}</span>
              </div>
            );
          })}
        </div>
      </section>

      {backupDue && (
        <Link to="/settings" className="banner">
          <span>Back up your workouts — one tap.</span> <IconChevron size={18} />
        </Link>
      )}

      {!active && (
        <>
          <h2 className="section-title">{routine ? 'Other routines' : 'Routines'}</h2>
          <div className="list">
            {routines
              .filter((r) => r.id !== routine?.id)
              .map((r: Routine) => {
                const day = schedule.find((s) => s.routineId === r.id)?.day ?? r.day;
                const [title, sub] = splitName(r.name);
                return (
                  <button key={r.id} className="list-row" onClick={() => go(r.id)}>
                    <span className={`row-tile ${r.onDemand ? 'tile-extra' : r.optional ? 'tile-opt' : ''}`}>
                      {r.onDemand ? '★' : day ? day.slice(0, 3) : '—'}
                    </span>
                    <span className="row-text">
                      <span className="row-title">{title}</span>
                      <span className="row-sub">
                        {sub || r.note || 'On demand'} · {r.estMinutes[0]}–{r.estMinutes[1]} min
                      </span>
                    </span>
                    <IconChevron />
                  </button>
                );
              })}
          </div>
        </>
      )}
    </main>
  );
}

function HeroTitle({ name }: { name: string }) {
  const [title, sub] = splitName(name);
  return (
    <span className="hero-titles">
      <span className="hero-title">{title}</span>
      {sub && <span className="hero-sub">{sub}</span>}
    </span>
  );
}
