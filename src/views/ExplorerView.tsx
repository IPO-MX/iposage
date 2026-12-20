import { useState, useMemo } from 'react'
import { ArrowUpDown, ChevronLeft, ChevronRight, Search, ArrowRight } from 'lucide-react'
import type { Desk, Case, IPO } from '../types/data'
import { multiple, money, ticker, periodKeys, periods, band, bands, date } from '../lib/format'
import { useDetail } from '../lib/dataClient'
import { Matrix, Passes } from '../components/DecisionDrawer'
import { Heading, Panel, Return, Stock, Table, TierBadge, Vote } from '../components/UI'

function Trace({ study, desk: d, ipo }: { study: Case; desk: Desk; ipo: IPO }) {
  const result = useDetail(ipo)
  const data = result?.data
  const boundary = data?.menu.findIndex((menu) => menu.find((r) => r.tier === 10)?.pool === 'B') ?? -1
  return (
    <Panel
      title={ticker(ipo.code) + ' · ' + study.title}
      sub={ipo.name + ' · ' + ipo.listing + ' · Pass 2 tool trajectory'}
      action={
        <button className="btn" onClick={() => d.inspect(ipo)}>
          Inspect full card <ArrowRight size={14} />
        </button>
      }
    >
      <div className="trace">
        <div className="traceIntro">
          <h3>Decision by account · HK$M</h3>
          <div className="stair">
            {ipo.tiers.map((t, i) => (
              <button
                key={i}
                className={i === boundary && ipo.code === '09606' ? 'boundary' : ''}
                aria-pressed={i === d.cap}
                aria-label={money(d.meta.caps[i]) + ' · ' + t + '×'}
                onClick={() => d.setCap(i)}
              >
                <span data-tier={t} style={{ height: t ? 8 + 4 * t : 4 }} />
                {t}×<small>{(d.meta.caps[i] / 100).toFixed(1)}</small>
              </button>
            ))}
          </div>
          {ipo.code === '09606' && boundary > 0 && (
            <small className="boundaryNote">
              At 10×, orders move from Pool A to Pool B at {money(d.meta.caps[boundary])}.
            </small>
          )}
          <h3>Realized outcome</h3>
          <p>{study.outcome}</p>
          <div className="strip">
            <div>
              First close
              <b>
                <Return value={ipo.ret * 100} />
              </b>
            </div>
            <div>
              Account P&L
              <b>
                <Return value={ipo.pnl[d.cap]} />
              </b>
            </div>
          </div>
          <div className="caution">
            <b>Trace audit</b>
            <p>{study.caveat}</p>
          </div>
        </div>
        <ol className="timeline">
          {study.steps.map(([tool, action, text], i) => (
            <li key={i}>
              <small>{tool}</small>
              <b>{action}</b>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
      <details>
        <summary>Analyst self-check · {study.quotes.length} original excerpts</summary>
        {study.quotes.map((q) => (
          <blockquote key={q}>{q}</blockquote>
        ))}
      </details>
      {data ? (
        <>
          <Matrix desk={d} detail={data} tiers={ipo.tiers} payoffs={{ C: data.pnl.C }} />
          <div className="pad">
            <Passes passes={data.passes} cap={d.cap} />
          </div>
        </>
      ) : (
        <p className="pad">{result?.error ? 'Decision file unavailable' : 'Loading passes…'}</p>
      )}
    </Panel>
  )
}
const labels = [
  'Decision',
  'Ticker & issuer',
  'Theme',
  'Rule',
  'Margin',
  'First close',
  'IPOSage',
  'Net P&L',
  'Vote',
  'Tools / pass',
]
function Ledger({ desk: d }: { desk: Desk }) {
  const [q, setQ] = useState(''),
    [filters, update] = useState<string[]>(['', '', '', '', '']),
    [sort, order] = useState([0, -1]),
    [page, go] = useState(0)
  const a = d.cap
  const options = [
    ['All periods', ...periodKeys.map((p) => periods[p])],
    ['All demand', ...bands.map((b) => b + '×')],
    ['All actions', 'Applied', 'Skipped'],
    ['All votes', 'Unanimous', 'Split'],
    ['All recognition', 'Unidentified (' + d.meta.unidentified + ')', 'Probe ID', 'Trace named'],
  ]
  const rows = useMemo(() => {
    const field = (r: IPO) =>
      [
        r.time,
        r.code,
        r.theme,
        r.regime,
        r.margin,
        r.ret,
        r.tiers[a],
        r.pnl[a],
        r.agreement[a],
        r.calls,
      ][sort[0]]
    return d.index
      .filter((r) => {
        const [p, m, t, v, id] = filters
        return (
          [r.code, ticker(r.code), r.name, r.theme]
            .join(' ')
            .toLowerCase()
            .includes(q.toLowerCase().trim()) &&
          (!p || periods[r.period] === p) &&
          (!m || band(r.margin) + '×' === m) &&
          (!t || (t === 'Applied') === r.tiers[a] > 0) &&
          (!v || (v === 'Unanimous') === (r.agreement[a] === 3)) &&
          (!id || (id === 'Probe ID' ? r.probe : id === 'Trace named' ? r.named : !r.probe && !r.named))
        )
      })
      .sort((x, y) => {
        const u = field(x),
          v = field(y)
        return (u > v ? 1 : u < v ? -1 : 0) * sort[1]
      })
  }, [a, d.index, q, filters, sort])
  const max = Math.max(0, Math.ceil(rows.length / 50) - 1),
    p = Math.min(page, max)
  function reset() {
    setQ('')
    update(['', '', '', '', ''])
    go(0)
  }
  return (
    <Panel
      title="Evaluated IPO ledger"
      sub={
        'Showing ' +
        rows.length +
        ' of ' +
        d.meta.n_eval +
        ' IPOs · ' +
        money(d.meta.caps[a]) +
        ' account · Decision dates in HKT'
      }
      action={
        <button className="link" onClick={reset}>
          Reset filters
        </button>
      }
    >
      <div className="filters">
        <label>
          <Search size={15} />
          <input
            type="search"
            placeholder="Ticker, issuer or theme"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              go(0)
            }}
          />
        </label>
        {options.map(([first, ...rest], i) => (
          <select
            key={first}
            aria-label={first}
            value={filters[i]}
            onChange={(e) => {
              update(filters.map((v, j) => (i === j ? e.target.value : v)))
              go(0)
            }}
          >
            <option value="">{first}</option>
            {rest.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ))}
      </div>
      <Table
        className="ledger"
        head={[
          ...labels.map((v, i) => (
            <button
              onClick={() => {
                order([i, i === sort[0] ? -sort[1] : i === 1 ? 1 : -1])
                go(0)
              }}
            >
              {v} {sort[0] === i ? sort[1] > 0 ? '↑' : '↓' : <ArrowUpDown size={11} />}
            </button>
          )),
          '',
        ]}
      >
        {rows.slice(p * 50, p * 50 + 50).map((r) => (
          <tr className="click" key={r.code} onClick={() => d.inspect(r)}>
            <td>{date(r.time)}</td>
            <td>
              <button>
                <Stock row={r} />
              </button>
            </td>
            <td title={r.theme}>{r.theme}</td>
            <td>{r.regime}</td>
            <td>{multiple(r.margin)}</td>
            <td>
              <Return value={r.ret * 100} />
            </td>
            <td>
              <TierBadge tier={r.tiers[a]} />
            </td>
            <td>
              <Return value={r.pnl[a]} />
            </td>
            <td>
              <Vote count={r.agreement[a]} />
            </td>
            <td title={r.calls + ' total calls across 3 passes'}>{Math.round(r.calls / 3)}</td>
            <td>
              <ChevronRight size={14} />
            </td>
          </tr>
        ))}
      </Table>
      {!rows.length && (
        <p className="pad">
          No matching decisions.{' '}
          <button className="link" onClick={reset}>
            Clear filters
          </button>
        </p>
      )}
      <div className="pagination">
        <p>
          IPOSage shows the median recommended tier across three independent passes. Vote counts
          passes at the median tier.
        </p>
        <button className="icon" aria-label="Previous page" disabled={p === 0} onClick={() => go(p - 1)}>
          <ChevronLeft />
        </button>{' '}
        {p + 1} / {max + 1}{' '}
        <button
          className="icon"
          aria-label="Next page"
          disabled={p === max}
          onClick={() => {
            go(p + 1)
            document.querySelector('.filters')?.closest('section')?.scrollIntoView()
          }}
        >
          <ChevronRight />
        </button>
      </div>
    </Panel>
  )
}
export function ExplorerView({ desk: d, code }: { desk: Desk; code?: string }) {
  const study = d.cases.find((r) => r.code === code?.padStart(5, '0'))
  return (
    <>
      <Heading title="IPO Explorer">
        Trace a published case or inspect any of the {d.meta.n_eval} evaluated offerings.
      </Heading>
      <div className="studies">
        {d.cases.map((c) => {
          const i = d.index.find((v) => v.code === c.code)!
          return (
            <a
              key={c.code}
              aria-current={study === c ? 'true' : undefined}
              href={'#/explorer' + (study === c ? '' : '/' + c.code)}
            >
              <div className="flex justify-between">
                <Stock row={i} />
                <Return value={i.ret * 100} />
              </div>
              <h2>{c.title}</h2>
              <p>{c.summary}</p>
              <span className="link">
                {study === c ? 'Close trace' : 'View full trace'} <ArrowRight size={14} />
              </span>
            </a>
          )
        })}
      </div>
      {study && (
        <Trace
          key={study.code}
          study={study}
          desk={d}
          ipo={d.index.find((i) => i.code === study.code)!}
        />
      )}
      <Ledger desk={d} />
    </>
  )
}
