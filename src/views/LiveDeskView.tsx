import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  ChevronRight,
  ShieldCheck,
  Layers3,
  LockKeyhole,
  BookOpen,
  Calculator,
  Workflow,
  Copy,
} from 'lucide-react'
import type { Desk, Prospective } from '../types/data'
import { stamp, stats, money, multiple, num, pct, segments } from '../lib/format'
import { TierBadge, Vote, Stock, Return, Panel, Table, Link, Amount } from '../components/UI'
import { CumulativeChart } from '../components/charts/CumulativeChart'
function countdown(ms: number) {
  if (ms <= 0) return 'Refresh pending'
  return [
    Math.floor(ms / 86400000) + 'd',
    (Math.floor(ms / 3600000) % 24) + 'h',
    (Math.floor(ms / 60000) % 60) + 'm',
  ].join(' ')
}
function Forward({ rows, desk: d }: { rows: Prospective[]; desk: Desk }) {
  const a = d.cap
  return (
    <Table
      className="forward"
      head={[
        'Ticker & issuer',
        'Cohort',
        'Theme',
        'Rule',
        'Margin',
        'Status',
        'Action',
        'Vote',
        'P(break) / E[r₁]',
        'Close / P&L',
        'Commitment',
      ]}
    >
      {rows.map((r) => {
        const t = r.median_tiers[a],
          order = r.menu[a].find((m) => m.tier === t)!
        const med = (k: 'p_break' | 'exp_return') => r.passes.map((p) => p[k]).sort((x, y) => x - y)[1]
        return (
          <tr key={r.code} className="click" onClick={() => d.inspect(r)}>
            <td>
              <button>
                <Stock row={r} />
              </button>
            </td>
            <td>
              <span className="tag ok">Prospective</span>
            </td>
            <td>{String(r.card.issuer.theme)}</td>
            <td>{r.regime}</td>
            <td>{multiple(r.margin)}</td>
            <td>
              <span className={'tag ' + (r.sha256 ? 'ok' : 'preliminary')}>
                {r.sha256 && <LockKeyhole size={12} />}
                {r.status === 'LIVE_SEALED'
                  ? 'Sealed T−2h'
                  : r.status === 'LIVE_PRELIMINARY'
                    ? 'Preliminary'
                    : 'Settled'}
              </span>
            </td>
            <td>
              <TierBadge tier={t} />
              {t > 0 && (
                <small>
                  {order.pool} · <Amount value={order.amount} />
                </small>
              )}
            </td>
            <td>
              <Vote count={r.passes.filter((p) => p.tiers[a] === t).length} />
            </td>
            <td>
              {pct(med('p_break') * 100, 0, false)} / {pct(med('exp_return') * 100)}
            </td>
            <td>
              <Return value={r.ret == null ? undefined : r.ret * 100} /> / <Return value={r.pnl?.[a]} />
            </td>
            <td>
              {r.sha256 ? (
                <>
                  <button
                    title="Copy hash"
                    onClick={(e) => {
                      e.stopPropagation()
                      navigator.clipboard.writeText(r.sha256!)
                    }}
                  >
                    {r.sha256.slice(0, 10)}… <Copy size={13} />
                  </button>
                  <small>{stamp(r.sealed_at!)}</small>
                </>
              ) : (
                'Pending'
              )}
            </td>
          </tr>
        )
      })}
    </Table>
  )
}
export function LiveDeskView({ desk: d }: { desk: Desk }) {
  const { live, meta, bench, cap: a, seg } = d
  const [expanded, setExpanded] = useState(false)
  const recent = expanded ? live.recent_cohort : live.recent_cohort.slice(0, 10)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])
  const settled = live.prospective_settled
  const ongoing = live.ongoing
  const upcoming = live.upcoming.filter((r) => Date.parse(r.decision.replace(' ', 'T')) > now)
  const sealed = [...ongoing.filter((r) => r.sha256), ...settled]
  const applied = sealed.filter((r) => r.median_tiers[a] > 0).length
  const won = settled.filter((r) => r.median_tiers[a] > 0)
  const next = Math.min(
    ...upcoming.map((v) => Date.parse(v.decision.replace(' ', 'T'))),
    ...ongoing.filter((r) => !r.sha256).map((r) => Date.parse(r.cutoff) - 7200000),
  )
  const { c, rank, profit } = stats(bench, seg)
  const total = ongoing.length + upcoming.length
  const active = d.rules.docs.filter((r) => !r.proposal)
  const correct = active.reduce((s, v) => s + v.correct, 0),
    fields = active.reduce((s, v) => s + v.n, 0)
  return (
    <>
      <h1 className="sr-only">Live Desk</h1>
      <div className="kpis">
        <div>
          <span>
            <CalendarClock />
            Offering queue
          </span>
          <strong>
            {total} <em>{total === 1 ? 'offering' : 'offerings'}</em>
          </strong>
          <p>
            {ongoing.length} active · {upcoming.length} scheduled
          </p>
        </div>
        <div>
          <span>
            <LockKeyhole />
            Forward ledger
          </span>
          <strong>
            {sealed.length} <em>sealed</em>
          </strong>
          <p>
            {sealed.length
              ? applied +
                ' apply · ' +
                (sealed.length - applied) +
                ' skip · ' +
                (won.length
                  ? pct((100 * won.filter((r) => r.pnl![a] > 0).length) / won.length, 0, false) +
                    ' hit rate'
                  : 'No fills yet')
              : 'Awaiting first commitment'}
          </p>
        </div>
        <a href="#/benchmark">
          <span>
            <Layers3 />
            {segments[seg]} benchmark
            <ArrowUpRight />
          </span>
          <strong className="forest">
            #{rank} · {pct(c.all)}
          </strong>
          <p>
            WR₂₀ {num(c.k20!, 2)} · {pct(profit, 1, false)} profitable · View 6-method benchmark
          </p>
        </a>
        <a href="#/rules">
          <span>
            <ShieldCheck />
            Active rule set
            <ArrowUpRight />
          </span>
          <strong>
            2025 <em>Reform</em>
          </strong>
          <p>
            FINI T+2 · {correct}/{fields} fields verified
          </p>
        </a>
      </div>
      <div className="deskgrid">
        <Panel
          title="Active & upcoming IPOs"
          sub="Hong Kong Main Board · Scheduled decisions · HKT"
          action={
            <span className="tag">
              <CalendarClock size={13} />
              {Number.isFinite(next) ? 'Next in ' + countdown(next - now) : 'Between windows'}
            </span>
          }
        >
          {ongoing.length + upcoming.length > 0 && (
            <Table className="scheduled" head={['Ticker & issuer', 'Decision', 'Listing', 'Status']}>
              {ongoing.map((row) => (
                <tr key={row.code} className="click" onClick={() => d.inspect(row)}>
                  <td>
                    <button>
                      <Stock row={row} />
                    </button>
                  </td>
                  <td>{stamp(row.decision_time_utc).slice(5, 16)}</td>
                  <td>
                    <span className="wideDate">{row.listing.slice(0, 5)}</span>
                    {row.listing.slice(5)}
                  </td>
                  <td>
                    <span className={'tag ' + (row.sha256 ? 'ok' : 'preliminary')}>
                      {row.sha256 && <LockKeyhole size={12} />}
                      {row.status === 'LIVE_SEALED' ? 'Sealed T−2h' : 'Preliminary'}
                    </span>
                  </td>
                </tr>
              ))}
              {upcoming.map((row) => (
                <tr key={row.code}>
                  <td>
                    <Stock row={row} />
                  </td>
                  <td>{stamp(row.decision).slice(5, 16)}</td>
                  <td>
                    <span className="wideDate">{row.listing.slice(0, 5)}</span>
                    {row.listing.slice(5)}
                  </td>
                  <td>
                    <span className="tag preliminary">Scheduled</span>
                  </td>
                </tr>
              ))}
            </Table>
          )}
          <div className="notice">
            <LockKeyhole size={16} />
            <div>
              <b>
                {ongoing.length
                  ? 'Prospective decisions below'
                  : upcoming.length
                    ? 'No recommendations issued yet'
                    : 'No active offers in this snapshot'}
              </b>
              <p>
                Forward entries require a SHA-256 seal by T−2h before the broker cutoff.{' '}
                {upcoming.length > 0 && 'Dates are provisional.'}
              </p>
            </div>
          </div>
        </Panel>
        <Panel
          title="Cumulative P&L"
          sub={segments[seg] + ' segment · ' + meta.n_eval + ' evaluated IPOs'}
          action={<Link to="benchmark">Benchmark</Link>}
        >
          <CumulativeChart key={seg} desk={d} seg={seg} compact />
        </Panel>
      </div>
      <div className="flow">
        <a href="#/rules">
          <b>01</b>
          <BookOpen />
          Rule Line
        </a>
        <ArrowRight />
        <a href="#/calculator">
          <b>02</b>
          <Calculator />
          Allotment Calculator
        </a>
        <ArrowRight />
        <a href="#/benchmark">
          <b>03</b>
          <Workflow />
          Three Analyst Passes
        </a>
        <div className="caseLinks">
          <span>Cases</span>
          <Link to="explorer/09606">9606.HK</Link>
          <Link to="explorer/03881">3881.HK</Link>
        </div>
      </div>
      {ongoing.length + settled.length > 0 && (
        <Panel title="Prospective decisions" sub="Three independent passes · Median forecasts">
          <Forward rows={[...ongoing, ...settled]} desk={d} />
        </Panel>
      )}
      <Panel
        title="Recent listings"
        sub={
          'Latest ' +
          recent.length +
          ' evaluated offers · ' +
          money(meta.caps[a]) +
          ' account · Select a row to inspect the decision'
        }
        action={<Link to="explorer">Explore all {meta.n_eval} IPOs</Link>}
      >
        <Table
          className="recent"
          head={[
            'Ticker & issuer',
            'Listing date',
            'Cohort',
            'Margin',
            'IPOSage',
            'Vote',
            'First close',
            'Net P&L',
            '',
          ]}
        >
          {recent.map((v) => {
            const r = d.index.find((i) => i.code === v.code)
            if (!r) return null
            return (
              <tr key={r.code} onClick={() => d.inspect(r)} className="click">
                <td>
                  <button>
                    <Stock row={r} />
                  </button>
                </td>
                <td>{r.listing}</td>
                <td>
                  {v.status === 'EVALUATION_COHORT' ? (
                    <span className="cohort">Benchmark</span>
                  ) : (
                    <span className="tag warn">Extension</span>
                  )}
                </td>
                <td>{multiple(r.margin)}</td>
                <td>
                  <TierBadge tier={r.tiers[a]} />
                </td>
                <td>
                  <Vote count={r.agreement[a]} />
                </td>
                <td>
                  <Return value={r.ret * 100} />
                </td>
                <td>
                  <Return value={r.pnl[a]} />
                </td>
                <td>
                  <ChevronRight size={15} />
                </td>
              </tr>
            )
          })}
        </Table>
        {live.recent_cohort.length > 10 && (
          <button
            className="recentToggle"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded
              ? 'Show latest 10 listings'
              : 'Show all ' + live.recent_cohort.length + ' recent listings'}
          </button>
        )}
        <div className="caption">
          IPOSage shows the median recommended tier across three independent passes. Net P&L is
          measured against fixed account capital.
        </div>
      </Panel>
    </>
  )
}
