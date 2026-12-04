import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { IconChevron } from '../components/Icons';
import { useSettings } from '../hooks';
import { exportBackup, importBackup } from '../lib/backup';
import { db } from '../lib/db';
import { funFacts } from '../lib/funfacts';
import { resetProgram } from '../lib/seed';
import { DAY_KEYS } from '../lib/stats';
import { allTimeTotals } from '../lib/workouts';
import type { DayKey } from '../types';

const DAY_NAMES: Record<DayKey, string> = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };

export default function Settings() {
  const settings = useSettings();
  const routines = useLiveQuery(() => db.routines.toArray(), [], []);
  const schedule = useLiveQuery(() => db.schedule.toArray(), [], []);
  const facts = useLiveQuery(async () => funFacts(await allTimeTotals(), settings?.weightUnit), [settings?.weightUnit], []);
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 3000);
  };

  const setDay = (day: DayKey, value: string) => {
    const r = routines.find((x) => x.id === value);
    db.schedule.put({ day, routineId: r?.id ?? null, optional: !!r?.optional, label: r ? undefined : 'Recovery' });
  };

  const onImport = async (f?: File) => {
    if (!f) return;
    if (!confirm('Replace ALL data on this phone with this backup?')) return;
    try {
      await importBackup(f);
      flash('Backup restored.');
    } catch (e) {
      alert((e as Error).message);
    }
    if (file.current) file.current.value = '';
  };

  const onReset = async () => {
    if (!confirm('Reset routines, exercises and schedule to the original program? Your workout history is kept.')) return;
    await resetProgram();
    flash('Program reset.');
  };

  return (
    <main className="screen">
      <header className="page-head"><h1>Settings</h1></header>


      <h2 className="section-title">Units</h2>
      <div className="segmented">
        {(['lbs', 'kg'] as const).map((u) => (
          <button key={u} className={settings?.weightUnit === u ? 'on' : ''} onClick={() => db.settings.update('app', { weightUnit: u })}>
            {u}
          </button>
        ))}
      </div>

      <h2 className="section-title">Routines</h2>
      <div className="list">
        {routines.map((r) => (
          <Link key={r.id} to={`/settings/routine/${r.id}`} className="list-row">
            <span className="row-title">{r.name}</span>
            <IconChevron />
          </Link>
        ))}
      </div>

      <h2 className="section-title">Schedule</h2>
      <div className="list">
        {DAY_KEYS.map((d) => {
          const s = schedule.find((x) => x.day === d);
          return (
            <label key={d} className="list-row">
              <span className="row-title">{DAY_NAMES[d]}</span>
              <select value={s?.routineId ?? ''} onChange={(e) => setDay(d, e.target.value)}>
                <option value="">{s?.label ?? 'Recovery'}</option>
                {routines.filter((r) => !r.onDemand).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </label>
          );
        })}
      </div>

      <h2 className="section-title">Backup</h2>
      <p className="hint">
        Your data lives only on this phone. Save a backup to Google Drive or Files now and then.
        {settings?.lastBackupAt ? ` Last backup: ${new Date(settings.lastBackupAt).toLocaleDateString()}.` : ' No backup yet.'}
      </p>
      <div className="btn-row">
        <button className="btn btn-primary" onClick={() => exportBackup().then((ok) => ok && flash('Backup saved.'))}>Back up now</button>
        <button className="btn btn-ghost" onClick={() => file.current?.click()}>Import</button>
        <input ref={file} type="file" accept="application/json,.json,text/plain,.txt" hidden onChange={(e) => onImport(e.target.files?.[0])} />
      </div>

      <h2 className="section-title">Program</h2>
      <button className="btn btn-ghost btn-block danger" onClick={onReset}>Reset program to default</button>

      <section className="card card-accent">
        <h2 className="accent-title">Fun facts</h2>
        {facts.length === 0 ? (
          <p className="hint">Finish your first workout to unlock some very scientific comparisons.</p>
        ) : (
          <ul className="facts-list">
            {facts.map((f) => (
              <li key={f.text}><span className="facts-emoji" aria-hidden="true">{f.emoji}</span><span>{f.text}</span></li>
            ))}
          </ul>
        )}
      </section>

      {msg && <div className="toast">{msg}</div>}
    </main>
  );
}
