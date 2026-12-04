import programJson from '../../program.json';
import type { Program } from '../types';
import { db } from './db';

export const defaultProgram = programJson as unknown as Program;

/** First launch: copy program.json into IndexedDB. */
export async function ensureSeeded() {
  const existing = await db.settings.get('app');
  if (existing) return;
  await db.transaction('rw', [db.settings, db.exercises, db.routines, db.schedule], async () => {
    await writeProgram();
    await db.settings.put({
      key: 'app',
      weightUnit: defaultProgram.settings.weightUnit ?? 'lbs',
      program: defaultProgram.settings,
      seededAt: Date.now(),
    });
  });
}

/** Restore routines, exercises and schedule. Workout history is untouched. */
export async function resetProgram() {
  await db.transaction('rw', [db.settings, db.exercises, db.routines, db.schedule], async () => {
    await Promise.all([db.exercises.clear(), db.routines.clear(), db.schedule.clear()]);
    await writeProgram();
    await db.settings.update('app', { program: defaultProgram.settings });
  });
}

async function writeProgram() {
  const p = structuredClone(defaultProgram);
  await db.exercises.bulkPut(p.exercises);
  await db.routines.bulkPut(p.routines);
  await db.schedule.bulkPut(p.schedule);
}

/** Ask Chrome to keep our data even when the phone is low on space. */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    /* not supported */
  }
}
