// Small SVG line chart. `lines` = [{ name, color, values, step }]
export default function Chart({ lines, labels, xTitle, marks = [] }) {
  const W = 640, H = 260, L = 56, B = 36, T = 10;
  const max = Math.max(1, ...lines.flatMap((l) => l.values));
  const n = labels.length;
  const x = (i) => L + (i * (W - L - 10)) / (n - 1);
  const y = (v) => T + (1 - v / max) * (H - T - B);
  const path = (l) => l.values.map((v, i) =>
    i === 0 ? `M${x(0)},${y(v)}` : l.step ? `H${x(i)}V${y(v)}` : `L${x(i)},${y(v)}`).join('');
  const short = (v) => v >= 1e5 ? `${(v / 1e5).toFixed(1)}L` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}k` : Math.round(v * 10) / 10;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={xTitle}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={L} x2={W - 10} y1={y(max * f)} y2={y(max * f)} stroke="#e3e8f2" />
            <text x={L - 6} y={y(max * f) + 4} textAnchor="end">{short(max * f)}</text>
          </g>
        ))}
        {marks.map((i) => <rect key={i} x={x(i) - 6} y={T} width="12" height={H - T - B} fill="#f8c9cf" />)}
        {lines.map((l) => <path key={l.name} d={path(l)} fill="none" stroke={l.color} strokeWidth="2.5" />)}
        {labels.map((t, i) => i % Math.ceil(n / 12) === 0 && <text key={i} x={x(i)} y={H - 20} textAnchor="middle">{t}</text>)}
        <text x={W / 2} y={H - 4} textAnchor="middle">{xTitle}</text>
      </svg>
      <div>{lines.map((l) => <span key={l.name} style={{ color: l.color, marginRight: 14 }}>■ {l.name}</span>)}</div>
    </div>
  );
}
