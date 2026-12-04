import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { db } from './lib/db';
import type { Exercise, Unit } from './types';

export function useSettings() {
  return useLiveQuery(() => db.settings.get('app'));
}

export function useUnit(): Unit {
  return useSettings()?.weightUnit ?? 'lbs';
}

export function useExercises(): Map<string, Exercise> {
  const list = useLiveQuery(() => db.exercises.toArray(), [], []);
  return new Map(list.map((e) => [e.id, e]));
}

/** Re-render every `ms` while `on`. */
export function useNow(ms = 1000, on = true) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms, on]);
  return now;
}

/** Keep the screen awake while mounted (Android Chrome). */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const get = async () => {
      try {
        if (document.visibilityState === 'visible' && 'wakeLock' in navigator)
          lock = await navigator.wakeLock.request('screen');
      } catch {
        /* denied or unsupported */
      }
    };
    get();
    document.addEventListener('visibilitychange', get);
    return () => {
      document.removeEventListener('visibilitychange', get);
      lock?.release().catch(() => {});
    };
  }, []);
}
