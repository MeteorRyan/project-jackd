import { db } from './db';

const TABLES = ['settings', 'exercises', 'routines', 'schedule', 'workouts', 'sets'] as const;

/**
 * Opens Android's share sheet (pick Google Drive) when available, otherwise downloads the file.
 * Returns false if the person cancelled.
 */
export async function exportBackup(): Promise<boolean> {
  const tables: Record<string, unknown[]> = {};
  for (const t of TABLES) tables[t] = await db.table(t).toArray();
  // Chrome on Android only shares certain file types, so the backup (JSON inside) is saved as .txt.
  const name = `jackd-backup-${new Date().toISOString().slice(0, 10)}.txt`;
  const json = JSON.stringify({ app: 'jackd', version: 1, exportedAt: Date.now(), tables });
  const file = new File([json], name, { type: 'text/plain' });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Jackd backup' });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
      download(file);
    }
  } else {
    download(file);
  }
  await db.settings.update('app', { lastBackupAt: Date.now() });
  return true;
}

function download(file: File) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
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
