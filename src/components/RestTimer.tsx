import { useEffect, useRef } from 'react';
import { useNow } from '../hooks';
import { fmtDuration } from '../lib/units';

interface Props {
  endsAt: number;
  total: number;
  next?: { tag: string; name: string; detail: string };
  onAdd: (sec: number) => void;
  onDone: () => void;
}

export default function RestTimer({ endsAt, total, next, onAdd, onDone }: Props) {
  const now = useNow(250);
  const left = Math.max(0, (endsAt - now) / 1000);
  const fired = useRef(false);

  useEffect(() => {
    fired.current = false;
  }, [endsAt]);

  useEffect(() => {
    if (left > 0 || fired.current) return;
    fired.current = true;
    try {
      navigator.vibrate?.([400, 150, 400]);
    } catch {
      /* unsupported */
    }
    onDone();
  }, [left, onDone]);

  const pct = total ? Math.min(100, (left / total) * 100) : 0;

  return (
    <div className="rest" role="timer" aria-live="polite">
      <div className="rest-track"><div className="rest-bar" style={{ width: `${pct}%` }} /></div>
      <div className="rest-body">
        <div className="rest-main">
          <div className="rest-label">Rest</div>
          <div className="rest-time">{fmtDuration(Math.ceil(left))}</div>
        </div>
        <div className="rest-actions">
          <button className="btn btn-ghost" onClick={() => onAdd(15)}>+15s</button>
          <button className="btn btn-primary" onClick={onDone}>Skip</button>
        </div>
      </div>
      {next && (
        <div className="rest-next">
          <span className="rest-next-label">Up next</span>
          <span className="rest-next-name"><b>{next.tag}</b> {next.name}</span>
          {next.detail && <span className="rest-next-detail">{next.detail}</span>}
        </div>
      )}
    </div>
  );
}
