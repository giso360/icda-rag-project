// Small hand-rolled SVG charts. Colours come from CSS variables so the theme stays in one place.

export function Sparkline({ values, tone }) {
  const w = 132
  const h = 38
  const max = Math.max(...values, 1)
  const pts = values.map((v, i) => [
    values.length === 1 ? w / 2 : (i * w) / (values.length - 1),
    h - 3 - (v / max) * (h - 8),
  ])
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const area = `${line} L${w} ${h} L0 ${h} Z`
  return (
    <svg className={`spark spark-${tone}`} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path className="spark-area" d={area} />
      <path className="spark-line" d={line} />
    </svg>
  )
}

export function Donut({ ok, bad }) {
  const total = ok + bad
  const r = 56
  const c = 2 * Math.PI * r
  const gap = ok && bad ? 4 : 0
  const okLen = total ? (ok / total) * c - gap : 0
  const badLen = total ? (bad / total) * c - gap : 0
  const rate = total ? Math.round((ok / total) * 100) : 0
  return (
    <svg className="donut" viewBox="0 0 160 160" role="img" aria-label={`${rate}% success rate`}>
      <circle className="donut-track" cx="80" cy="80" r={r} />
      {ok > 0 && (
        <circle
          className="donut-ok"
          cx="80"
          cy="80"
          r={r}
          strokeDasharray={`${okLen} ${c - okLen}`}
          transform="rotate(-90 80 80)"
        />
      )}
      {bad > 0 && (
        <circle
          className="donut-bad"
          cx="80"
          cy="80"
          r={r}
          strokeDasharray={`${badLen} ${c - badLen}`}
          strokeDashoffset={-(okLen + gap)}
          transform="rotate(-90 80 80)"
        />
      )}
      <text className="donut-num" x="80" y="82" textAnchor="middle">
        {total ? `${rate}%` : '–'}
      </text>
      <text className="donut-cap" x="80" y="102" textAnchor="middle">
        success rate
      </text>
    </svg>
  )
}
