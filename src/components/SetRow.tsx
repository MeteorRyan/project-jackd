import { useRef, useState } from 'react';
import { fmtWeight, parseIntSafe, parseWeight } from '../lib/units';
import type { ExerciseType, SetLog, Unit } from '../types';
import { IconCheck, IconTrash } from './Icons';

export interface SetValues {
  weight?: number | null;
  reps?: number | null;
  seconds?: number | null;
  secondsR?: number | null;
}

interface Props {
  id?: string;
  label: string;
  type: ExerciseType;
  perSide?: boolean;
  unit: Unit;
  prev?: string;
  placeholder: SetValues;
  logged?: SetLog;
  isNext?: boolean;
  warmup?: boolean;
  /** 'edit' = past workout: no "Last" column, trash instead of ✓. */
  mode?: 'log' | 'edit';
  onCheck: (v: SetValues) => void;
  onUncheck: () => void;
  onEdit: (v: SetValues) => void;
}

const str = (n: number | null | undefined) => (n == null ? '' : String(n));

/** One set: [label] [previous] [field] [field] [✓]. Tapping ✓ with empty fields uses the placeholders. */
export default function SetRow(p: Props) {
  const { type, unit, logged } = p;
  const timed = type === 'duration';
  const edit = p.mode === 'edit';
  const fromLog = (l?: SetLog): [string, string] =>
    l ? (timed ? [str(l.seconds), str(l.secondsR)] : [fmtWeight(l.weight, unit), str(l.reps)]) : ['', ''];
  const [a, setA] = useState(() => fromLog(logged)[0]);
  const [b, setB] = useState(() => fromLog(logged)[1]);
  const refA = useRef<HTMLInputElement>(null);
  const refB = useRef<HTMLInputElement>(null);

  const phA = timed ? str(p.placeholder.seconds) : fmtWeight(p.placeholder.weight, unit);
  const phB = timed ? str(p.placeholder.secondsR) : str(p.placeholder.reps);
  const showB = !timed || p.perSide;

  const focus = (r: React.RefObject<HTMLInputElement>) => {
    r.current?.focus();
    return null;
  };

  const read = (): SetValues | null => {
    const va = a !== '' ? a : phA;
    const vb = b !== '' ? b : phB;
    if (timed) {
      const seconds = parseIntSafe(va);
      const secondsR = p.perSide ? parseIntSafe(vb) : null;
      if (seconds == null) return focus(refA);
      if (p.perSide && secondsR == null) return focus(refB);
      return { seconds, secondsR };
    }
    const reps = parseIntSafe(vb);
    const weight = va === '' ? null : parseWeight(va, unit);
    if (type === 'weight_reps' && weight == null) return focus(refA);
    if (reps == null) return focus(refB);
    return { weight, reps };
  };

  const toggle = () => {
    if (logged) {
      // Keep the values in the row, so tapping ✓ again restores the set exactly.
      const [la, lb] = fromLog(logged);
      setA(la);
      setB(lb);
      return p.onUncheck();
    }
    const v = read();
    if (!v) return;
    if (a === '') setA(phA);
    if (b === '' && showB) setB(phB);
    (document.activeElement as HTMLElement | null)?.blur();
    p.onCheck(v);
  };

  const commitEdit = () => {
    if (!logged) return;
    const v = read();
    if (v) p.onEdit(v);
  };

  const cls = ['set-row', logged && 'is-done', p.isNext && 'is-next', p.warmup && 'is-warmup', edit && 'compact']
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cls} id={p.id}>
      <span className="set-label">{p.label}</span>
      {!edit && <span className="set-prev">{p.prev ?? '—'}</span>}
      <input
        ref={refA}
        className="set-input"
        inputMode={timed ? 'numeric' : 'decimal'}
        placeholder={timed ? phA || 'sec' : phA || (type === 'reps_only' ? 'BW' : unit)}
        value={a}
        onChange={(e) => setA(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={commitEdit}
        aria-label={timed ? (p.perSide ? 'Left seconds' : 'Seconds') : type === 'reps_only' ? 'Added weight' : 'Weight'}
      />
      {showB ? (
        <input
          ref={refB}
          className="set-input"
          inputMode="numeric"
          placeholder={phB || (timed ? 'sec' : 'reps')}
          value={b}
          onChange={(e) => setB(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={commitEdit}
          aria-label={timed ? 'Right seconds' : 'Reps'}
        />
      ) : (
        <span />
      )}
      {edit ? (
        <button className="set-check set-delete" onClick={p.onUncheck} aria-label="Delete set">
          <IconTrash size={20} />
        </button>
      ) : (
        <button className="set-check" onClick={toggle} aria-label={logged ? 'Undo set' : 'Log set'}>
          <IconCheck size={26} />
        </button>
      )}
    </div>
  );
}
