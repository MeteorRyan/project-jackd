import { db } from './db';

const TABLES = ['settings', 'exercises', 'routines', 'schedule', 'workouts', 'sets'] as const;

export async function exportBackup() {
  const tables: Record<string, unknown[]> = {};
  for (const t of TABLES) tables[t] = await db.table(t).toArray();
  const blob = new Blob([JSON.stringify({ app: 'jackd', version: 1, exportedAt: Date.now(), tables })], {
    type: 'application/json',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `jackd-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  await db.settings.update('app', { lastBackupAt: Date.now() });
}

/** Replace everything with the contents of a backup file. */
export async function importBackup(file: File) {
  const data = JSON.parse(await file.text());
  if (data?.app !== 'jackd' || !data.tables) throw new Error('That file is not a Jackd backup.');
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) {
      await db.table(t).clear();
      if (Array.isArray(data.tables[t])) await db.table(t).bulkPut(data.tables[t]);
    }
  });
}
