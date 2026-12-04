interface Point { x: number; y: number }

/** Minimal SVG line chart: dates on x, one value on y. */
export default function LineChart({ points, format }: { points: Point[]; format: (y: number) => string }) {
  if (points.length < 2)
    return <p className="empty small">Log this exercise in two sessions to see a trend.</p>;
  const W = 320, H = 160, P = { l: 36, r: 12, t: 12, b: 22 };
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (y0 === y1) { y0 -= 5; y1 += 5; }
  const pad = (y1 - y0) * 0.15; y0 = Math.max(0, y0 - pad); y1 += pad;
  const sx = (x: number) => P.l + ((x - x0) / (x1 - x0 || 1)) * (W - P.l - P.r);
  const sy = (y: number) => P.t + (1 - (y - y0) / (y1 - y0)) * (H - P.t - P.b);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
  const ticks = [y0, (y0 + y1) / 2, y1];
  const date = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const last = points[points.length - 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Top working weight over time">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={P.l} x2={W - P.r} y1={sy(t)} y2={sy(t)} className="chart-grid" />
          <text x={P.l - 6} y={sy(t) + 4} textAnchor="end" className="chart-label">{format(t)}</text>
        </g>
      ))}
      <path d={`${d} L${sx(last.x)},${H - P.b} L${sx(x0)},${H - P.b} Z`} className="chart-area" />
      <path d={d} className="chart-line" />
      {points.map((p) => <circle key={p.x} cx={sx(p.x)} cy={sy(p.y)} r={3} className="chart-dot" />)}
      <text x={P.l} y={H - 4} className="chart-label">{date(x0)}</text>
      <text x={W - P.r} y={H - 4} textAnchor="end" className="chart-label">{date(x1)}</text>
    </svg>
  );
}
