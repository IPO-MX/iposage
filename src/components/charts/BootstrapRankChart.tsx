import { useState } from 'react'
import type { Desk, Seg } from '../../types/data'
import { methods, names, pct } from '../../lib/format'
import { Panel, Toggle } from '../UI'
import { useWidth } from './LinePlot'
const palette = ['#0f5132', '#409575', '#9dc7b6', '#c9d6e2', '#869cb7', '#465b78']
export function BootstrapRankChart({ desk: d, seg }: { desk: Desk; seg: Seg }) {
  const [mode, set] = useState('fixed')
  const [focus, on] = useState(0)
  const { width, ref } = useWidth()
  const rows = methods.map((m) =>
    d.bench.F3_bootstrap.find((r) => r.method === m && r.scheme === mode && r.segment === seg)!,
  )
  const w = width - 165
  return (
    <Panel
      title="Total P&L rank"
      sub="2,000 bootstrap draws"
      action={
        <Toggle
          options={['fixed', 'two']}
          value={mode}
          onChange={set}
          label={(m) => (m === 'fixed' ? 'Fixed' : 'IPO + pass')}
        />
      }
    >
      <div className="chart" ref={ref}>
        <div className="legend">
          {palette.map((v, i) => (
            <span key={v}>
              <i style={{ background: v }} />#{i + 1}
            </span>
          ))}
        </div>
        <svg width="100%" height={220} aria-label="Rank probabilities from first to sixth">
          <text x={width - 3} y={12} textAnchor="end">
            #1 share
          </text>
          {rows.map((r, j) => {
            let start = 0
            return (
              <g
                key={r.method}
                transform={'translate(0,' + (j * 33 + 22) + ')'}
                onPointerEnter={() => on(j)}
                tabIndex={0}
                onFocus={() => on(j)}
              >
                <text y={15} fontWeight={focus === j ? 600 : 400}>
                  {names[r.method]}
                </text>
                {([1, 2, 3, 4, 5, 6] as const).map((rank, i) => {
                  const value = r[('rank' + rank) as 'rank1']
                  const x = start
                  start += value
                  return (
                    <rect
                      x={107 + (w * x) / 100}
                      width={(w * value) / 100}
                      height={20}
                      key={rank}
                      fill={palette[i]}
                    >
                      <title>
                        Rank {rank} · {pct(value, 2, false)}
                      </title>
                    </rect>
                  )
                })}
                {r.rank1 > 18 && (
                  <text className="inBar" x={107 + (w * r.rank1) / 200} y={14} textAnchor="middle">
                    {pct(r.rank1, 1, false)}
                  </text>
                )}
                <text y={15} x={width - 3} textAnchor="end">
                  {pct(r.rank1, 1, false)}
                </text>
              </g>
            )
          })}
        </svg>
        <p>
          {names[rows[focus].method]} ·{' '}
          {([1, 2, 3, 4, 5, 6] as const).map((i) => pct(rows[focus][`rank${i}`], 2, false)).join(' / ')}
        </p>
      </div>
      <p className="caption">
        Right column shows first-place frequency. Resampling only analyst passes places IPOSage first in{' '}
        {pct(d.bench.pass_resample.find((r) => r.segment === seg)!.first_pct, 1, false)} of draws.
      </p>
    </Panel>
  )
}
