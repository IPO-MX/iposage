import { useState } from 'react'
import type { Desk, Method, Seg } from '../../types/data'
import { colors, names, methods, stamp, pct } from '../../lib/format'
import { LinePlot } from './LinePlot'
export function CumulativeChart({
  desk: d,
  seg,
  compact = false,
}: {
  desk: Desk
  seg: Seg
  compact?: boolean
}) {
  const [off, hide] = useState<Method[]>([])
  const data = d.bench.F2_cumulative
  const list: Method[] = compact ? ['C'] : methods
  const lines = list.map((m) => ({
    label: names[m],
    color: colors[m],
    weight: m === 'C' ? 2.4 : 1.5,
    dash: m === 'rule' ? '5 3' : m === 'atop' && !compact ? '2 2' : undefined,
    data: data.map((r) => r[`${seg}_${m}`]),
    fill: compact && m === 'C',
  }))
  const years = [...new Set(data.map((r) => r.date.slice(0, 4)))]
  const bands = ['R1 · Pre-FINI', 'R2 · FINI T+2', 'R3 · 2025 Reform'].map((label, i) => {
    const start = data.findIndex((r) => r.regime === label.slice(0, 2)),
      end = data.findLastIndex((r) => r.regime === label.slice(0, 2))
    return {
      start,
      end: Math.min(data.length - 1, end + 1),
      label,
      fill: ['#f5f7f9', '#f0f5fb', '#edf8f2'][i],
    }
  })
  return (
    <div className="chart">
      <div className="legend">
        {list.map((m, j) => (
          <button
            key={m}
            aria-pressed={!off.includes(m)}
            onClick={() =>
              hide((o) =>
                o.includes(m) ? o.filter((x) => x !== m) : o.length === list.length - 1 ? o : [...o, m],
              )
            }
          >
            <i style={{ background: colors[m] }} />
            {names[m]}
            {compact && <strong style={{ color: colors[m] }}>{pct(lines[j].data.at(-1))}</strong>}
          </button>
        ))}
      </div>
      <LinePlot
        aria="Cumulative fixed-capital profit and loss by IPO"
        series={lines.filter((_, j) => !off.includes(list[j]))}
        compact={compact}
        height={compact ? 192 : 320}
        guides={
          compact
            ? [
                { at: bands[1].start, label: 'FINI' },
                { at: bands[2].start, label: '2025 Reform' },
              ]
            : []
        }
        bands={compact ? [] : bands}
        labels={years.map((year, j) => [
          j === years.length - 1 ? data.length - 1 : data.findIndex((r) => r.date.startsWith(year)),
          j === years.length - 1
            ? new Date(d.meta.end).toLocaleDateString('en-GB', {
                month: 'short',
                year: 'numeric',
                timeZone: 'UTC',
              })
            : year,
        ])}
        title={(i) => (
          <>
            {stamp(data[i].time)} · {data[i].regime}
          </>
        )}
      />
    </div>
  )
}
