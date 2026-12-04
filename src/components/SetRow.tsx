import { useEffect, useRef, useState } from 'react';
import { useNow } from '../hooks';
import type { SetValues } from '../lib/prefill';
import { fmtWeight, parseIntSafe, parseWeight } from '../lib/units';
import type { ExerciseType, SetLog, Unit } from '../types';
import { IconCheck, IconTrash } from './Icons';

export type { SetValues };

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

type Hold = { phase: 'L' | 'switch' | 'R'; startedAt: number; endsAt: number } | null;

const SWITCH_SEC = 5;
const str = (n: number | null | undefined) => (n == null ? '' : String(n));
const buzz = (p: number[]) => {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* unsupported */
  }
};

/** One set: [label] [previous | hold timer] [field] [field] [✓]. Tapping ✓ with empty fields uses the placeholders. */
export default function SetRow(p: Props) {
  const { type, unit, logged } = p;
  const timed = type === 'duration';
  const edit = p.mode === 'edit';
  const fromLog = (l?: SetLog): [string, string] =>
    l ? (timed ? [str(l.seconds), str(l.secondsR)] : [fmtWeight(l.weight, unit), str(l.reps)]) : ['', ''];
  const [a, setA] = useState(() => fromLog(logged)[0]);
  const [b, setB] = useState(() => fromLog(logged)[1]);
  const [hold, setHold] = useState<Hold>(null);

  // Show saved values whenever they load or change (e.g. reopening the app mid-workout).
  // On undo they're left in place, so ✓ restores the set.
  const savedSig = logged ? `${logged.id}|${logged.weight}|${logged.reps}|${logged.seconds}|${logged.secondsR}|${unit}` : '';
  useEffect(() => {
    if (!logged) return;
    const [la, lb] = fromLog(logged);
    setA(la);
    setB(lb);
  }, [savedSig]);
  const refA = useRef<HTMLInputElement>(null);
  const refB = useRef<HTMLInputElement>(null);
  const now = useNow(200, !!hold);

  const phA = timed ? str(p.placeholder.seconds) : fmtWeight(p.placeholder.weight, unit);
  const phB = timed ? str(p.placeholder.secondsR) : str(p.placeholder.reps);
  const showB = !timed || p.perSide;
  const targetA = parseIntSafe(a || phA) || 30;
  const targetB = parseIntSafe(b || phB) || targetA;

  // Hold timer: Left → 5s to switch → Right, then log the set automatically.
  useEffect(() => {
    if (!hold || now < hold.endsAt) return;
    const t = Date.now();
    if (hold.phase === 'L' && p.perSide) {
      buzz([200]);
      setA(String(targetA));
      setHold({ phase: 'switch', startedAt: t, endsAt: t + SWITCH_SEC * 1000 });
    } else if (hold.phase === 'switch') {
      buzz([200]);
      setHold({ phase: 'R', startedAt: t, endsAt: t + targetB * 1000 });
    } else {
      buzz([400, 150, 400]);
      setHold(null);
      if (hold.phase === 'R') {
        setB(String(targetB));
        p.onCheck({ seconds: targetA, secondsR: targetB });
      } else {
        setA(String(targetA));
        p.onCheck({ seconds: targetA, secondsR: null });
      }
    }
  }, [now, hold]);

  // While holding, mark the page so the exercise link doesn't navigate away mid-plank.
  useEffect(() => {
    if (!hold) return;
    document.body.dataset.holding = '1';
    return () => {
      delete document.body.dataset.holding;
    };
  }, [hold]);

  const startHold = () => {
    const t = Date.now();
    if (!hold) return setHold({ phase: 'L', startedAt: t, endsAt: t + targetA * 1000 });
    const held = Math.max(1, Math.round((t - hold.startedAt) / 1000));
    if (hold.phase === 'L' && p.perSide) {
      // Stopped on Left: keep what was held, move on to the switch.
      setA(String(held));
      return setHold({ phase: 'switch', startedAt: t, endsAt: t + SWITCH_SEC * 1000 });
    }
    if (hold.phase === 'switch') return setHold({ phase: 'R', startedAt: t, endsAt: t + targetB * 1000 });
    // Stopped on the last side: log what was actually held.
    buzz([200]);
    setHold(null);
    if (hold.phase === 'R') {
      setB(String(held));
      p.onCheck({ seconds: parseIntSafe(a) ?? targetA, secondsR: held });
    } else {
      setA(String(held));
      p.onCheck({ seconds: held, secondsR: null });
    }
  };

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
    setHold(null);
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
    buzz([25]); // tiny tap so you feel the set register
    (document.activeElement as HTMLElement | null)?.blur();
    p.onCheck(v);
  };

  const commitEdit = () => {
    if (!logged) return;
    const v = read();
    if (v) p.onEdit(v);
  };

  const left = hold ? Math.max(0, Math.ceil((hold.endsAt - now) / 1000)) : 0;
  const holdLabel = !hold ? `▶ ${targetA}s` : hold.phase === 'switch' ? `Switch ${left}` : `${p.perSide ? hold.phase + ' ' : ''}${left}s`;

  const cls = ['set-row', logged && 'is-done', p.isNext && 'is-next', p.warmup && 'is-warmup', edit && 'compact', hold && 'is-holding']
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cls} id={p.id}>
      <span className="set-label">{p.label}</span>
      {!edit &&
        (timed && !logged ? (
          <button className="hold-btn" onClick={startHold} aria-label={hold ? 'Stop hold timer' : 'Start hold timer'}>
            {holdLabel}
          </button>
        ) : (
          <span className="set-prev">{p.prev ?? '—'}</span>
        ))}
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
