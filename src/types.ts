export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type Region = 'upper' | 'lower' | 'core';
export type ExerciseType = 'weight_reps' | 'reps_only' | 'duration';
export type Unit = 'lbs' | 'kg';

export interface Exercise {
  id: string;
  name: string;
  region: Region;
  equipment: string;
  muscles: string[];
  type: ExerciseType;
  perSide?: boolean;
}

export interface RoutineItem {
  exerciseId: string;
  repMin?: number;
  repMax?: number;
  durationSec?: number;
  perSide?: boolean;
}

export interface Group {
  label: string;
  rounds: number;
  restSec: number;
  items: RoutineItem[];
}

export interface Routine {
  id: string;
  name: string;
  day: DayKey | null;
  optional?: boolean;
  onDemand?: boolean;
  note?: string;
  estMinutes: [number, number];
  groups: Group[];
}

export interface ScheduleDay {
  day: DayKey;
  routineId: string | null;
  label?: string;
  optional?: boolean;
}

export interface ProgramSettings {
  weightUnit: Unit;
  defaultRounds: number;
  increments: Record<'upper' | 'lower', { min: number; max: number }>;
  mandatoryWorkoutsPerWeek: number;
  optionalWorkoutsPerWeek: number;
  [k: string]: unknown;
}

export interface Program {
  settings: ProgramSettings;
  schedule: ScheduleDay[];
  exercises: Exercise[];
  routines: Routine[];
}

export interface AppSettings {
  key: 'app';
  weightUnit: Unit;
  program: ProgramSettings;
  seededAt: number;
  lastBackupAt?: number;
}

export type WorkoutKind = 'mandatory' | 'optional' | 'extra';

export interface WorkoutSummary {
  durationSec: number;
  workingSets: number;
  volume: number;
  prs: string[];
}

export interface Workout {
  id?: number;
  routineId: string;
  routine: Routine; // snapshot at start
  kind: WorkoutKind;
  status: 'active' | 'done' | 'discarded';
  startedAt: number;
  finishedAt?: number;
  rounds: Record<string, number>; // per group label
  split: Record<string, boolean>; // per group label
  warmups: Record<string, number>; // per `${group}|${exerciseId}`
  restEndsAt?: number | null;
  restTotalSec?: number;
  summary?: WorkoutSummary;
}

export interface SetLog {
  id?: number;
  workoutId: number;
  routineId: string;
  exerciseId: string;
  group: string;
  round: number; // 1-based; warm-ups numbered separately
  warmup: boolean;
  weight?: number | null; // always stored in lbs
  reps?: number | null;
  seconds?: number | null;
  secondsR?: number | null;
  completedAt: number;
}
