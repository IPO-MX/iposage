import { useState } from 'react'
import type { Behavior } from '../../types/data'
import { num, pct } from '../../lib/format'
import { Panel } from '../UI'
import { useWidth } from './LinePlot'
export function ToolPhaseChart({ b }: { b: Behavior }) {
  const { ref, width } = useWidth(),
    [focus, set] = useState<number | null>(null)
  const keys = Object.keys(b.tools[0]).filter((k) => k !== 'bin')
  const palette = ['#285e77', '#d99851', '#9586b4', '#5b9b89', '#ae4b65', '#b7c4d1']
  const totals = b.tools.map((t) => keys.reduce((s, k) => s + t[k], 0))
  const total = totals.reduce((a, b) => a + b, 0)
  const share = (key: string) =>
    focus == null
      ? b.tools.reduce((sum, decile) => sum + decile[key], 0) / total
      : b.tools[focus][key] / totals[focus]
  const labels = [
    { name: 'Past stats', at: 1 },
    { name: 'Allotment & pairing', at: 4 },
    { name: 'Prospectus', at: 2 },
    { name: 'Own code', at: 7 },
  ]
  const x = (i: number) => 35 + ((width - 42) * i) / 9
  const y = (i: number, j: number) =>
    179 - (170 * keys.slice(0, j).reduce((s, k) => s + b.tools[i][k], 0)) / totals[i]
  const line = (j: number) => b.tools.map((_, i) => x(i) + ',' + y(i, j))
  return (
    <Panel
      title="Tool use across a session"
      sub={num(total, 0) + ' calls · ' + num(b.runs, 0) + ' runs including history'}
    >
      <div className="chart phases" ref={ref}>
        <div className="legend">
          {keys.map((k, i) => (
            <span key={k}>
              <i style={{ background: palette[i] }} />
              {k} {pct(share(k) * 100, 1, false)}
            </span>
          ))}
        </div>
        <svg
          width="100%"
          height="215"
          className="deciles"
          tabIndex={0}
          aria-label="Tool use by decile. Use the arrow keys to inspect."
          onPointerLeave={() => set(null)}
          onBlur={() => set(null)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') set(null)
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault()
              const dir = e.key === 'ArrowLeft' ? -1 : 1
              set(focus == null ? (dir === 1 ? 0 : 9) : Math.min(9, Math.max(0, focus + dir)))
            }
          }}
          onPointerMove={(e) =>
            set(
              Math.min(
                9,
                Math.max(
                  0,
                  Math.round(
                    ((e.clientX - e.currentTarget.getBoundingClientRect().left - 35) * 9) / (width - 42),
                  ),
                ),
              ),
            )
          }
        >
          {keys.map((k, j) => (
            <polygon
              key={k}
              points={[...line(j), ...line(j + 1).reverse()].join(' ')}
              fill={palette[j]}
              stroke="white"
              strokeWidth=".7"
            />
          ))}
          {[0, 50, 100].map((v) => (
            <text key={v} x="32" y={183 - 1.7 * v} textAnchor="end">
              {v}%
            </text>
          ))}
          {width >= 420 &&
            labels.map(({ name, at }, j) => (
              <text
                key={name}
                className={'areaLabel area' + j}
                x={x(at)}
                y={(y(at, j) + y(at, j + 1)) / 2 + 4}
                textAnchor="middle"
              >
                {name}
              </text>
            ))}
          {focus != null && (
            <line
              className="crosshair"
              x1={x(focus)}
              x2={x(focus)}
              y1="9"
              y2="179"
              stroke="#111827"
              strokeDasharray="3 2"
            />
          )}
          <text x="35" y="201">
            Start
          </text>
          <text x={x(4.5)} y="201" textAnchor="middle">
            {focus == null
              ? 'Hover across deciles to inspect'
              : 'Decile ' + (focus + 1) + ' · ' + num(totals[focus], 0) + ' calls'}
          </text>
          <text x={width - 7} y="201" textAnchor="end">
            End
          </text>
        </svg>
        <div className="topicHead">
          <h4>Reason topics</h4>
          <span>
            <i />
            Applied
          </span>
          <span>
            <i className="skipped" />
            Skipped
          </span>
        </div>
        {Object.entries(b.topics).map(([k, t]) => (
          <div key={k} className="topic">
            <span>{k}</span>
            <svg width="100%" height="15">
              <line x1="0" x2="100%" y1="8" y2="8" stroke="#eef1f4" strokeWidth="3" />
              <line
                x1={t.applied + '%'}
                x2={t.skipped + '%'}
                y1="8"
                y2="8"
                stroke="#83959b"
                strokeWidth="2"
              />
              <circle
                r="3.5"
                cx={t.skipped + '%'}
                cy="8"
                fill="white"
                stroke="#64748B"
                strokeWidth="1.6"
              />
              <circle r="3.2" cx={t.applied + '%'} cy="8" fill="#0f5132" />
            </svg>
            <span>
              {num(t.applied)} / {num(t.skipped)}%
            </span>
          </div>
        ))}
        <div className="topic">
          <svg className="topicAxis" width="100%" height={21}>
            {[0, 50, 100].map((v) => (
              <g key={v}>
                <line x1={v + '%'} x2={v + '%'} y1="0" y2="4" stroke="#94a3b8" />
                <text x={v + '%'} y={17} textAnchor={v === 0 ? 'start' : v === 50 ? 'middle' : 'end'}>
                  {v}%
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>
    </Panel>
  )
}
