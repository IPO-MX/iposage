import { Fragment } from 'react'
import { scaleLinear } from 'd3-scale'
import { names, num, pct, tone } from '../../lib/format'
import type { Desk, Seg } from '../../types/data'
import { Panel, Table, Return, Link } from '../UI'
export function AblationDeltaChart({ desk: d, seg: s }: { desk: Desk; seg: Seg }) {
  const rows = d.bench.T3_ablations
  const cap = -150
  const upper = Math.max(0, ...rows.map((r) => r[`delta_${s}`]))
  const x = scaleLinear([cap, upper], [1, 99]).clamp(true)
  const groups = ['Static alternatives', 'Component removals', 'Sizing on identical applications']
  const impact = d.rules.impact.find((r) => r.segment === s)!
  return (
    <Panel
      title="Ablations & dynamic sizing"
      sub="Each alternative replaces IPOSage against the same five baselines. Fixed tiers retain the same application set."
    >
      <Table
        className="ablation"
        head={[
          'Variant',
          'WR₂₀',
          'Profitable windows',
          'Total P&L',
          'Δ vs. IPOSage (pp)',
          'Change in P&L',
        ]}
      >
        {groups.map((title, i) => (
          <Fragment key={title}>
            <tr className="group-row">
              <td colSpan={6}>{title}</td>
            </tr>
            {rows.slice(i * 4, i * 4 + 4).map((r) => {
              const delta = r[`delta_${s}`]
              return (
                <tr key={r.variant} className={r.variant === 'C' ? 'ours' : ''}>
                  <td>{r.variant === 'C' ? 'IPOSage dynamic' : names[r.variant]}</td>
                  <td>{num(r[`rank_${s}`], 2)}</td>
                  <td>
                    {pct(
                      d.bench.profitable_windows.find(
                        (v) => v.method === r.variant && v.pool === 'Ablation',
                      )![s],
                      1,
                      false,
                    )}
                  </td>
                  <td>
                    <Return value={r[`total_${s}`]} d={1} />
                  </td>
                  <td className={tone(delta)}>{num(delta)}</td>
                  <td>
                    <svg width="100%" height="16" aria-label={num(delta) + ' percentage points'}>
                      <title>{num(delta, 3)} pp</title>
                      <rect
                        x={Math.min(x(delta), x(0)) + '%'}
                        y="3"
                        width={Math.abs(x(delta) - x(0)) + '%'}
                        height="10"
                        fill={delta < 0 ? '#bd5c5c' : '#0e744b'}
                      />
                      <line x1={x(0) + '%'} x2={x(0) + '%'} y1="0" y2="16" stroke="#8793a2" />
                      {delta < cap && (
                        <path d="M6 14l5 -12 M11 14l5 -12" stroke="white" strokeWidth="2.2" />
                      )}
                    </svg>
                  </td>
                </tr>
              )
            })}
          </Fragment>
        ))}
      </Table>
      <div className="caption">
        <p>Bar length capped at −150 pp. Exact deltas shown at left.</p>
        Stale rules on {d.rules.n} post-reform offers · WR₂₀ {num(impact.current.k20, 2)} →{' '}
        {num(impact.old.k20, 2)} · {num(impact.old.total - impact.current.total)} pp &nbsp;{' '}
        <Link to="rules">Inspect counterfactual</Link>
      </div>
    </Panel>
  )
}
