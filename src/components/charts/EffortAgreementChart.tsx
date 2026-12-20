import { useState } from 'react'
import { scaleLinear } from 'd3-scale'
import type { Behavior } from '../../types/data'
import { bands, num, pct } from '../../lib/format'
import { Panel } from '../UI'
import { useWidth } from './LinePlot'
export function EffortAgreementChart({ b }: { b: Behavior }) {
  const { width, ref } = useWidth()
  const [idx, set] = useState(3)
  const step = (width - 35) / 6,
    x = (i: number) => 32 + step * (i + 0.5)
  const y = scaleLinear([0, 80], [134, 12]),
    z = scaleLinear([0, 100], [305, 181])
  const band = bands[idx],
    e = b.effort[band],
    a = b.agree[band]
  const points = (f: (s: string) => number) => bands.map((s, i) => x(i) + ',' + f(s)).join(' ')
  return (
    <Panel
      title="Effort & three-pass agreement"
      sub="Margin demand at decision · Shading marks the 3–50× bands"
    >
      <div className="chart" ref={ref}>
        <div className="legend">
          <span>
            <i style={{ background: '#0f5132' }} />
            Median calls & IQR
          </span>
          <span>
            <i style={{ background: '#2563eb' }} />
            Apply or skip
          </span>
          <span>
            <i style={{ background: '#64748b' }} />
            Exact tier
          </span>
        </div>
        <svg width="100%" height={350}>
          {(
            [
              [y, [0, 20, 40, 60, 80]],
              [z, [0, 25, 50, 75, 100]],
            ] as const
          ).map(([f, ticks], n) => (
            <g key={n}>
              <rect
                x={x(1.5)}
                y={f(ticks.at(-1)!)}
                width={step * 2}
                height={f(0) - f(ticks.at(-1)!)}
                fill="#fff8e9"
              />
              {ticks.map((v) => (
                <g key={v}>
                  <text x="28" y={f(v) + 4} textAnchor="end">
                    {v}
                    {n ? '%' : ''}
                  </text>
                  <line x1={32} x2={width} y1={f(v)} y2={f(v)} stroke="#e2e6eb" />
                </g>
              ))}
            </g>
          ))}
          <polygon
            fill="#c2dfd3"
            opacity=".75"
            points={
              points((s) => y(b.effort[s].calls_q3)) +
              ' ' +
              points((s) => y(b.effort[s].calls_q1))
                .split(' ')
                .reverse()
                .join(' ')
            }
          />
          {(
            [
              ['#0f5132', (s: string) => y(b.effort[s].calls_med)],
              ['#2563eb', (s: string) => z(100 * b.agree[s].apply)],
              ['#64748b', (s: string) => z(100 * b.agree[s].tier)],
            ] as const
          ).map(([c, f]) => (
            <g key={c}>
              <polyline points={points(f)} stroke={c} fill="none" strokeWidth="2" />
              {bands.map((s, i) => (
                <circle key={s} cx={x(i)} cy={f(s)} r={idx === i ? 5 : 3} fill={c} />
              ))}
            </g>
          ))}
          {bands.map((s, i) => (
            <g key={s} onPointerEnter={() => set(i)} tabIndex={0} onFocus={() => set(i)}>
              <text
                x={x(i)}
                y="327"
                textAnchor="middle"
                transform={step < 48 ? 'rotate(-32 ' + x(i) + ' 327)' : undefined}
              >
                {s}×
              </text>
              <rect x={x(i - 0.5)} width={step} height={315} fill="transparent" />
            </g>
          ))}
        </svg>
        <p>
          {band}× · {e.n_ipo} IPOs · {e.calls_med} calls (IQR {e.calls_q1}–{e.calls_q3}) ·{' '}
          {pct(a.apply * 100, 1, false)} apply/skip · {pct(a.tier * 100, 1, false)} tier ·{' '}
          {num(e.turns_med, 0)} turns
        </p>
      </div>
    </Panel>
  )
}
