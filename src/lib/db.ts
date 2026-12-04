import Dexie, { type Table } from 'dexie';
import type { AppSettings, Exercise, Routine, ScheduleDay, SetLog, Workout } from '../types';

class JackdDB extends Dexie {
  settings!: Table<AppSettings, string>;
  exercises!: Table<Exercise, string>;
  routines!: Table<Routine, string>;
  schedule!: Table<ScheduleDay, string>;
  workouts!: Table<Workout, number>;
  sets!: Table<SetLog, number>;

  constructor() {
    super('jackd');
    this.version(1).stores({
      settings: 'key',
      exercises: 'id, *muscles',
      routines: 'id, day',
      schedule: 'day',
      workouts: '++id, status, startedAt, [routineId+startedAt]',
      sets: '++id, workoutId, [exerciseId+completedAt], completedAt',
    });
  }
}

export const db = new JackdDB();
