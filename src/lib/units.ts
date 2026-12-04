import type { Unit } from '../types';

const KG_PER_LB = 0.45359237;

export function round1(v: number) {
  return Math.round(v * 10) / 10;
}

/** lbs (stored) → number in the display unit. */
export function toUnit(lbs: number, unit: Unit) {
  return round1(unit === 'kg' ? lbs * KG_PER_LB : lbs);
}

/** lbs (stored) → display string, '' for empty. */
export function fmtWeight(lbs: number | null | undefined, unit: Unit) {
  if (lbs == null) return '';
  return String(toUnit(lbs, unit));
}

/** User input in display unit → lbs, or null. */
export function parseWeight(s: string, unit: Unit): number | null {
  const n = parseFloat(s.replace(',', '.'));
  if (!isFinite(n) || n < 0) return null;
  return unit === 'kg' ? n / KG_PER_LB : n;
}

export function parseIntSafe(s: string): number | null {
  const n = parseInt(s, 10);
  return isFinite(n) && n >= 0 ? n : null;
}

export function fmtVolume(lbs: number, unit: Unit) {
  return Math.round(toUnit(lbs, unit)).toLocaleString();
}

export function fmtDuration(sec: number) {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  if (h) return `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  return `${m}:${String(ss).padStart(2, '0')}`;
}

export function fmtMinutes(sec: number) {
  return `${Math.max(1, Math.round(sec / 60))} min`;
}
