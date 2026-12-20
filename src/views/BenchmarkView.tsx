import { useState, Fragment } from 'react'
import type { Desk, Horizon, Seg, Score, Benchmark } from '../types/data'
import { segs, segments, names, periods, periodKeys, methods, num, pct, stats } from '../lib/format'
import { Heading, Panel, Return, Toggle, Table } from '../components/UI'
import { CumulativeChart } from '../components/charts/CumulativeChart'
import { BootstrapRankChart } from '../components/charts/BootstrapRankChart'
import { AblationDeltaChart } from '../components/charts/AblationDeltaChart'
import { EffortAgreementChart } from '../components/charts/EffortAgreementChart'
import { ToolPhaseChart } from '../components/charts/ToolPhaseChart'
const horizons = [10, 20, 30] as const
const cls = (key: string) => (key === 'C' ? 'ours' : key === 'judge' ? 'separate' : '')
function profitable(b: Benchmark, s: Seg, k: Horizon, method: string, pool = 'Main') {
  return b.profitable_windows.find((row) => row.method === method && row.pool === pool && row.k === k)![
    s
  ]
}
function Leaderboard({ b, meta, s, k }: { b: Benchmark; meta: Desk['meta']; s: Seg; k: Horizon }) {
  const rows = b.T2_main.filter((r) => r.segment === s).sort(
    (a, c) => (a[`k${k}`] ?? 99) - (c[`k${k}`] ?? 99),
  )
  const values = (r: Score) => [
    r.k10,
    r.k20,
    r.k30,
    ...horizons.map((h) => profitable(b, s, h, r.method)),
    r['2223'],
    r['2024'],
    r['25pre'],
    r.postB,
    r.all,
  ]
  const sorted = values(rows[0]).map((_, j) =>
    rows
      .filter((r) => r.method !== 'judge')
      .map((r) => values(r)[j]!)
      .sort((a, c) => (j < 3 ? a - c : c - a)),
  )
  return (
    <Panel
      title={segments[s] + ' · Six-method leaderboard'}
      sub="Lower window rank is better. Bold indicates first place and underline marks second."
    >
      <Table
        className="scores"
        groupHead={
          <tr>
            <th scope="col" rowSpan={2}>
              Method
            </th>
            <th scope="colgroup" colSpan={3}>
              Window rank ↓
            </th>
            <th scope="colgroup" colSpan={3}>
              Profitable windows (%) ↑
            </th>
            <th scope="colgroup" colSpan={5}>
              Total P&L (% of capital) ↑
            </th>
          </tr>
        }
        head={[
          ...[...horizons, ...horizons].map((h) => 'k=' + h),
          ...periodKeys.map(
            (p) => (p === 'postB' ? 'Post' : periods[p]) + ' (n=' + meta.periods[p] + ')',
          ),
          'All (n=' + meta.n_eval + ')',
        ]}
      >
        {rows.map((row) => (
          <tr key={row.method} className={cls(row.method)}>
            <td>{names[row.method]}</td>
            {values(row).map((value, j) => {
              const pos = row.method === 'judge' ? -1 : sorted[j].indexOf(value!)
              return (
                <td
                  key={j}
                  className={
                    (pos === 0 ? 'best ' : pos === 1 ? 'runner ' : '') +
                    (j < 6 && horizons[j % 3] === k ? 'chosen' : '')
                  }
                >
                  {value == null ? (
                    '—'
                  ) : j < 3 ? (
                    num(value, 2)
                  ) : j < 6 ? (
                    pct(value, 1, false)
                  ) : (
                    <Return value={value} d={1} />
                  )}
                </td>
              )
            })}
          </tr>
        ))}
      </Table>
      <p className="caption">
        LLM direct is outside the ranking pool. WR averages ranks over overlapping windows and three
        accounts. Profit is the share of windows with positive P&L.
      </p>
      <details>
        <summary>Common risk cap · all methods with or without risk management</summary>
        <Table head={['Method', 'WR₂₀ · no cap', 'With cap', 'P&L · no cap', 'With cap']}>
          {methods.map((m) => {
            const [a, c] = ['No RM', 'All RM'].map((block) =>
              b.T1_RM.find(
                (r) => r.block === block && r.method.replace('_nat', '').replace('RM', 'C') === m,
              )!,
            )
            return (
              <tr key={m} className={cls(m)}>
                <td>{names[m]}</td>
                <td>{num(a[`rank_${s}`], 2)}</td>
                <td>{num(c[`rank_${s}`], 2)}</td>
                <td>
                  <Return value={a[`total_${s}`]} />
                </td>
                <td>
                  <Return value={c[`total_${s}`]} />
                </td>
              </tr>
            )
          })}
        </Table>
      </details>
    </Panel>
  )
}
function Robustness({ d, s, k }: { d: Desk; s: Seg; k: Horizon }) {
  const b = d.bench,
    block = b.T9_block.find((r) => r.segment === s && r.k === k)!
  const rows = b.T9_periods.filter((r) => r.method === 'C' && r.group in periods)
  return (
    <Panel
      title="Robustness & concentration"
      sub={'Paired block resampling · IPOSage win rate at k = ' + k}
    >
      <div className="blockrates">
        {methods
          .filter((m) => m !== 'C')
          .map((m) => (
            <div key={m}>
              {names[m]}
              <b>{pct(block[m], 2, false)}</b>
            </div>
          ))}
      </div>
      <Table head={['Remove own gains', 'WR₂₀', 'Position', 'P&L', 'Best baseline']}>
        {b.T8_removal.filter(
          (r) => r.mode === 'own' && r.segment === s && [0, 1, 3].includes(r.drop),
        ).map((r) => (
          <tr key={r.drop}>
            <td>{r.drop ? 'Top ' + r.drop : 'None'}</td>
            <td>{num(r.C_k20, 2)}</td>
            <td>#{r.pos20}</td>
            <td>
              <Return value={r.C_total} d={1} />
            </td>
            <td>
              <Return value={r.baseline_total} d={1} />
            </td>
          </tr>
        ))}
      </Table>
      <p className="caption">
        Across segments, IPOSage leads{' '}
        {rows.reduce((a, r) => a + horizons.filter((h) => r[`pos${h}`] === 1).length, 0)}/
        {rows.length * 3} period and horizon settings. Total P&L is positive in{' '}
        {rows.filter((r) => r.total > 0).length}/{rows.length} period and segment pairs.
      </p>
      <details>
        <summary>Period leaders, demand and selection</summary>
        <Table head={['Period', 'IPOs', 'Margin', 'Leader', 'IPOSage rank', 'P&L']}>
          {periodKeys.map((p) => {
            const group = b.T9_periods.filter((r) => r.segment === s && r.group === p)
            const c = group.find((r) => r.method === 'C')!,
              m = b.T10_market.find((r) => r.period === p)!
            return (
              <tr key={p}>
                <td>{periods[p]}</td>
                <td>{m.n}</td>
                <td>{num(m.margin)}×</td>
                <td>{names[group.find((r) => r[`pos${k}`] === 1)!.method]}</td>
                <td>#{c[`pos${k}`]}</td>
                <td>
                  <Return value={c.total} />
                </td>
              </tr>
            )
          })}
        </Table>
        <Table head={['Return gap (pp)', ...periodKeys.map((p) => periods[p])]}>
          {methods.map((m) => (
            <tr key={m}>
              <td>{names[m]}</td>
              {periodKeys.map((p) => {
                const v = b.T10_gaps.find((r) => r.period === p && r.method === m)![`gap_${s}`]
                return <td key={p}>{v == null ? '—' : num(v)}</td>
              })}
            </tr>
          ))}
        </Table>
        <p className="caption">
          Mean first-day return of applications minus skips. Missing when one side is empty.
        </p>
      </details>
      <details>
        <summary>Additional robustness checks</summary>
        <Table head={['Condition', 'WR₂₀ position', 'P&L position']}>
          {b.T7_robust.map((r) => (
            <tr key={r.condition}>
              <td>{r.condition}</td>
              <td>#{r[`rank_${s}`]}</td>
              <td>#{r[`total_${s}`]}</td>
            </tr>
          ))}
        </Table>
      </details>
    </Panel>
  )
}
function Risk({ d, s }: { d: Desk; s: Seg }) {
  const b = d.bench,
    m = d.meta,
    within = b.fc_probe.find((r) => r.year.startsWith('within'))!,
    year = b.T9_periods.find(
      (v) => v.group === String(m.latestYear) && v.segment === s && v.method === 'C',
    )
  return (
    <div className="pair">
      <Panel
        title="Risk profile"
        sub="Loss rate among applications · Drawdown and worst loss as a share of capital"
      >
        <Table head={['Method', 'Applied', 'Loss rate', 'Drawdown', 'Worst', 'Losses >5%']}>
          {b.T6_risk.map((r) => (
            <tr key={r.method} className={cls(r.method)}>
              <td>{names[r.method]}</td>
              <td>{pct(r[`apply_${s}`], 1, false)}</td>
              <td>{pct(r[`lose_${s}`], 1, false)}</td>
              <td>{pct(r[`drawdown_${s}`], 1, false)}</td>
              <td>
                <Return value={r[`worst_${s}`]} d={1} />
              </td>
              <td>{num(r[`N5_${s}`])}</td>
            </tr>
          ))}
        </Table>
        <p className="caption">
          Loss counts and worst single-IPO losses are averaged over the three accounts. RM applies the
          common risk cap.
        </p>
        <details>
          <summary>Concentration in each method’s ten largest gains</summary>
          <Table head={['Method', 'Share of total P&L']}>
            {b.top10.map((r) => (
              <tr key={r.method}>
                <td>{names[r.method]}</td>
                <td>{pct(r[s], 1, false)}</td>
              </tr>
            ))}
          </Table>
        </details>
      </Panel>
      <Panel
        title="Memorization audit"
        sub={
          m.unidentified +
          ' unidentified IPOs · ' +
          m.probe +
          ' probe hits · ' +
          m.named +
          ' named in traces · ' +
          m.both +
          ' overlap'
        }
      >
        <div className="blockrates">
          <div>
            Returns recalled
            <b>
              {b.recall} / {m.n_eval}
            </b>
          </div>
          <div>
            Within-year AUC<b>{num(within.auc_named, 2)}</b>
          </div>
          <div>
            {m.latestYear} probe hits
            <b>
              {m.yearProbe} / {m.yearCount}
            </b>
          </div>
        </div>
        <Table head={['Unidentified subset', 'WR₂₀', 'Profitable', 'Total P&L']}>
          {b.T4_unrecognized.map((r) => (
            <tr key={r.method} className={cls(r.method)}>
              <td>{names[r.method]}</td>
              <td>{num(r[`rank_${s}`], 2)}</td>
              <td>{pct(profitable(b, s, 20, r.method, 'Unrecognized'), 1, false)}</td>
              <td>
                <Return value={r[`total_${s}`]} d={1} />
              </td>
            </tr>
          ))}
        </Table>
        <p className="caption">
          The direct probe supplied name and date. Forced choice asks whether the debut closed below
          offer. Within-year AUC weights 2022–25 by IPO count.{' '}
          {year && (
            <>
              In {m.latestYear}, IPOSage ranks #{year.pos20} on WR₂₀ for this segment.
            </>
          )}
        </p>
        <details>
          <summary>Forced-choice results & recognition split</summary>
          <Table
            head={['Year', 'N', 'Majority', 'Named', 'Masked', 'Named AUC', 'Masked AUC', 'Margin AUC']}
          >
            {b.fc_probe.map((r) => (
              <tr key={r.year}>
                <td>{r.year}</td>
                <td>{r.n ?? '—'}</td>
                {[r.base, r.named, r.masked].map((v, i) => (
                  <td key={i}>{pct(v, 1, false)}</td>
                ))}
                {[r.auc_named, r.auc_masked, r.auc_margin].map((v, i) => (
                  <td key={i}>{num(v, 2)}</td>
                ))}
              </tr>
            ))}
          </Table>
          <Table head={['P&L by probe', 'No hit', '2268.HK', 'Other hits']}>
            {b.T11_recognition.map((r) => (
              <tr key={r.method}>
                <td>{names[r.method]}</td>
                <td>
                  <Return value={r[`unidentified_${s}`]} />
                </td>
                <td>
                  <Return value={r[`2268_${s}`]} />
                </td>
                <td>
                  <Return value={r[`other_${s}`]} />
                </td>
              </tr>
            ))}
          </Table>
        </details>
      </Panel>
    </div>
  )
}
export function BenchmarkView({ desk: d }: { desk: Desk }) {
  const [k, setK] = useState<Horizon>(20),
    [all, setAll] = useState(false)
  const shown = all ? segs : [d.seg]
  const sections = ['Performance', 'Ablations & sizing', 'Agent behaviour', 'Risk & memorization']
  return (
    <>
      <Heading title="Benchmark">
        {d.meta.n_eval} IPOs · Fixed capital, non-compounded · Three accounts per segment · Native median
        versus five risk-managed baselines
      </Heading>
      <div className="ribbon">
        <div className="controls">
          <div className="controls">
            <span>Scope</span>
            <Toggle
              options={['current', 'all'] as const}
              value={all ? 'all' : 'current'}
              onChange={(v) => setAll(v === 'all')}
              label={(v) =>
                v === 'all' ? 'All 3 segments' : 'Current segment (' + segments[d.seg] + ')'
              }
            />
          </div>
          <div className="controls">
            <span>Window</span>
            <Toggle options={horizons} value={k} onChange={setK} label={(h) => 'k = ' + h} />
          </div>
        </div>
        <div className="jumps">
          {sections.map((v, i) => (
            <button
              key={v}
              onClick={() => document.getElementById('part' + i)?.scrollIntoView({ behavior: 'smooth' })}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      <div id="part0" />
      <div className={all ? 'multiples' : ''}>
        {shown.map((s) => {
          const { c } = stats(d.bench, s)
          return (
            <Panel
              key={s}
              title={'Cumulative P&L · ' + segments[s]}
              sub="Ordered by decision time · % of account capital"
              action={
                <strong className="headline">
                  <Return value={c.all} d={1} />
                </strong>
              }
            >
              <CumulativeChart desk={d} seg={s} />
            </Panel>
          )
        })}
      </div>
      {shown.map((s) => (
        <Fragment key={s}>
          <Leaderboard b={d.bench} meta={d.meta} s={s} k={k} />
          <div className="pair">
            <BootstrapRankChart desk={d} seg={s} />
            <Robustness d={d} s={s} k={k} />
          </div>
        </Fragment>
      ))}
      {all ? (
        <h2 id="part1" className="sectionTitle">
          {sections[1]}
        </h2>
      ) : (
        <div id="part1" className="sectionAnchor" />
      )}
      {shown.map((s) => (
        <Fragment key={s}>
          {all && <h3>{segments[s]}</h3>}
          <AblationDeltaChart desk={d} seg={s} />
        </Fragment>
      ))}
      <h2 id="part2" className="sectionTitle">
        {sections[2]}
      </h2>
      <div className="pair">
        <EffortAgreementChart b={d.bench.behavior} />
        <ToolPhaseChart b={d.bench.behavior} />
      </div>
      <h2 id="part3" className="sectionTitle">
        {sections[3]}
      </h2>
      {shown.map((s) => (
        <Fragment key={s}>
          {all && <h3>{segments[s]}</h3>}
          <Risk key={s} d={d} s={s} />
        </Fragment>
      ))}
    </>
  )
}
