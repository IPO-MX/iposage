import { useEffect, useRef, useState } from 'react'
import { Copy, LockKeyhole, X } from 'lucide-react'
import type { Decision, Desk, Detail, Fields, IPO, Pass, Prospective } from '../types/data'
import { useDetail } from '../lib/dataClient'
import { money, names, num, pct, stamp, ticker } from '../lib/format'
import { Amount, Return, Table, TierBadge } from './UI'

export function Matrix({
  desk: d,
  detail,
  tiers,
  payoffs,
}: {
  desk: Desk
  detail: Decision
  tiers: number[]
  payoffs?: Record<string, number[]>
}) {
  const selected = (i: number) => (d.cap === i ? 'selected' : undefined)
  const cells = tiers.map((t, j) => detail.menu[j].find((m) => m.tier === t)!)
  return (
    <Table
      className="matrix"
      head={[
        'Account',
        ...d.meta.caps.map((v, i) => (
          <button aria-pressed={d.cap === i} onClick={() => d.setCap(i)}>
            {money(v)}
          </button>
        )),
      ]}
    >
      {detail.passes.map((p, k) => (
        <tr key={k}>
          <td>Pass {k + 1}</td>
          {p.tiers.map((t, i) => (
            <td key={i} className={selected(i)}>
              {t}×
            </td>
          ))}
        </tr>
      ))}
      <tr className="ours">
        <td>Median</td>
        {tiers.map((t, i) => (
          <td key={i} className={selected(i)}>
            <TierBadge tier={t} />
          </td>
        ))}
      </tr>
      <tr>
        <td>Pool</td>
        {cells.map((v, i) => (
          <td key={i} className={selected(i)}>
            {v.pool ?? '—'}
          </td>
        ))}
      </tr>
      <tr>
        <td>Order · HK$M</td>
        {cells.map((v, i) => (
          <td key={i} className={selected(i)}>
            {v.amount === 0 ? '—' : num(v.amount / 1e6, 3)}
          </td>
        ))}
      </tr>
      {payoffs &&
        Object.entries(payoffs).map(([key, row]) => (
          <tr key={key} className={key === 'C' ? 'ours' : ''}>
            <td>{names[key]}</td>
            {row.map((v, i) => (
              <td key={i} className={selected(i)}>
                <Return value={v} d={3} />
              </td>
            ))}
          </tr>
        ))}
    </Table>
  )
}
export function Passes({ passes, cap }: { passes: Pass[]; cap: number }) {
  return (
    <div className="passes">
      {passes.map((p, j) => (
        <article key={j}>
          <div className="flex items-center justify-between">
            <h3>Pass {j + 1}</h3>
            <TierBadge tier={p.tiers[cap]} />
          </div>
          <div className="forecast">
            P(break) <b>{pct(100 * p.p_break, 1, false)}</b> · E[r₁]{' '}
            <Return value={p.exp_return * 100} d={1} />
          </div>
          <p>{p.reason}</p>
          {p.translated && <small>One non-English fragment translated.</small>}
          <small>
            {p.turns} turns · {p.tool_calls} calls · {num(p.seconds, 0)} s
          </small>
        </article>
      ))}
    </div>
  )
}
const labels: Record<string, string> = {
  offer_mcap_hkd_m: 'Market cap (HK$M)',
  global_offer_hkd_m: 'Global offer (HK$M)',
  free_float_hkd_m: 'Free float (HK$M)',
  public_tranche_hkd_m: 'Public tranche (HK$M)',
  cornerstone_pct: 'Cornerstone share',
  margin_d1m: 'Margin multiple',
  jyb_forecast_multiple: 'Demand forecast (×)',
  projected_final_multiple: 'Projected demand (×)',
  preipo_rounds: 'Pre-IPO rounds',
  preipo_lockup: 'Pre-IPO lock-up',
  preipo_last_discount_pct: 'Last pre-IPO discount (%)',
  top5_customer_pct: 'Top 5 customers (%)',
  last20_mean: 'Last 20 mean return',
  last20_break: 'Last 20 below offer',
  hsi_ret20: 'HSI return (20 days)',
  hibor_1m: 'HIBOR (1 month, %)',
  southbound_20d_hkd_bn: 'Southbound (20 days, HK$bn)',
  interest_pct: 'Financing APR (%)',
  cash_fee_hkd: 'Cash fee (HK$)',
  fee_fixed_hkd: 'Margin fee (HK$)',
  n: 'Concurrent IPOs',
  n_big_offers: 'Large concurrent offers',
  largest_hkd_m: 'Largest concurrent (HK$M)',
}
function CardFields({ fields }: { fields: Fields }) {
  return (
    <dl>
      {Object.entries(fields).map(([key, val]) => {
        if (val && typeof val === 'object') return <CardFields key={key} fields={val} />
        const label =
          labels[key] ??
          key
            .replaceAll('_', ' ')
            .replace('pct', '(%)')
            .replace('hkd m', '(HK$M)')
            .replace(/^./, (c) => c.toUpperCase())
        const value =
          typeof val === 'number' &&
          [
            'cornerstone_pct',
            'retail_float_share',
            'offer_fraction',
            'price_range_width',
            'last20_mean',
            'last20_break',
            'hsi_ret20',
            'cornerstone_unknown_share',
          ].includes(key)
            ? pct(val * 100, 1, false)
            : val === null
              ? '—'
              : typeof val === 'boolean'
                ? val
                  ? 'Yes'
                  : 'No'
                : String(val)
        return (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        )
      })}
    </dl>
  )
}
function Commitment({ row }: { row: Prospective }) {
  const [verified, set] = useState('Checking…'),
    [copied, copy] = useState('')
  useEffect(() => {
    if (row.payload && !crypto.subtle) {
      set('Verification unavailable')
      return
    }
    if (row.payload)
      crypto.subtle
        .digest('SHA-256', new TextEncoder().encode(row.payload))
        .then((b) =>
          set(
            Array.from(new Uint8Array(b), (v) => v.toString(16).padStart(2, '0')).join('') === row.sha256
              ? 'Digest verified'
              : 'Digest mismatch',
          ),
        )
        .catch(() => set('Verification unavailable'))
  }, [row])
  if (!row.sha256) return <p>Preliminary decision · No commitment issued</p>
  return (
    <details open>
      <summary>
        <LockKeyhole size={14} /> SHA-256 · {verified}
      </summary>
      <div className="pad">
        <p>
          Sealed {stamp(row.sealed_at!)} · {stamp(row.sealed_at!, true)}
        </p>
        <code>{row.sha256}</code>
        <div className="controls">
          {['Hash', 'Payload'].map((k) => (
            <button
              key={k}
              className="btn"
              onClick={() =>
                navigator.clipboard
                  .writeText(k === 'Hash' ? row.sha256! : row.payload!)
                  .then(() => copy(k))
              }
            >
              <Copy size={13} />
              {copied === k ? 'Copied' : 'Copy ' + k.toLowerCase()}
            </button>
          ))}
        </div>
        <pre>{row.payload}</pre>
        <p>
          The digest covers the exact UTF-8 payload below the hash. Publication time must be checked
          separately in the release history.
        </p>
      </div>
    </details>
  )
}
export function DecisionDrawer({
  desk: d,
  record: r,
  close,
}: {
  desk: Desk
  record: IPO | Prospective
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const sections = ['Decisions', '3 Passes', 'Card', '9×4 Menu']
  function jump(index: number) {
    const el = dialog.current!
    const target = el.querySelector<HTMLElement>('#decision-section-' + index)
    if (!target) return
    if (target instanceof HTMLDetailsElement) target.open = true
    const top = el.querySelector('.drawerTop')!.getBoundingClientRect().bottom
    el.scrollBy({ top: target.getBoundingClientRect().top - top - 12 })
  }
  const live = 'status' in r
  const result = useDetail(live ? undefined : r)
  const data = live ? r : result?.data
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = ''
    }
  }, [])
  const time = live ? r.decision_time_utc : r.time
  const pay = live
    ? r.pnl
      ? { C: r.pnl }
      : undefined
    : (data as Detail | undefined)?.pnl
      ? { C: (data as Detail).pnl.C }
      : undefined
  return (
    <dialog
      ref={dialog}
      aria-label="Decision inspector"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="drawer">
        <div className="drawerTop">
          <div className="drawerhead">
            <div>
              <span className="eyebrow">
                {ticker(r.code)} · {r.regime} · {live ? r.status.replaceAll('_', ' ') : 'Evaluation'}
              </span>
              <h2>{r.name}</h2>
            </div>
            <button className="icon" aria-label="Close decision" onClick={close}>
              <X />
            </button>
          </div>
          {data && (
            <div className="drawerNav">
              {sections.map((label, index) => (
                <button key={label} aria-label={label} onClick={() => jump(index)}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="drawerbody">
          <div className="strip">
            <div>
              Decision<b>{stamp(time)}</b>
              <small>{stamp(time, true)}</small>
            </div>
            <div>
              Listing<b>{r.listing}</b>
            </div>
            <div>
              First close
              <b>
                <Return value={r.ret == null ? undefined : r.ret * 100} />
              </b>
            </div>
            <div>
              {live ? 'Broker cutoff' : 'Recognition audit'}
              <b>
                {live
                  ? stamp(r.cutoff)
                  : [r.probe && 'Probe ID', r.named && 'Trace named'].filter(Boolean).join(' + ') ||
                    'Unidentified'}
              </b>
            </div>
          </div>
          {live && <Commitment row={r} />}
          {data ? (
            <>
              <h3 id="decision-section-0">Account decisions & settled P&L</h3>
              <Matrix desk={d} detail={data} tiers={live ? r.median_tiers : r.tiers} payoffs={pay} />
              <h3 id="decision-section-1">Independent analyst passes · {money(d.meta.caps[d.cap])}</h3>
              <Passes passes={data.passes} cap={d.cap} />
              <h3 id="decision-section-2">Point-in-time card · {data.card.rule_period}</h3>
              <div className="cards">
                {(['offering', 'demand', 'issuer', 'market'] as const).map((k, i) => (
                  <div key={k}>
                    <h4>
                      {['Offering terms', 'Demand at decision', 'Issuer fields', 'Macro conditions'][i]}
                    </h4>
                    <CardFields fields={data.card[k]} />
                  </div>
                ))}
              </div>
              <details id="decision-section-3">
                <summary>Feasible menu · nine accounts × four tiers</summary>
                <Table head={['Capital', '0× Skip', '1× Cash', '5× Margin', '10× Margin']}>
                  {data.menu.map((row, j) => (
                    <tr key={j}>
                      <td>{money(d.meta.caps[j])}</td>
                      {row.map((v) => (
                        <td key={v.tier}>
                          {v.tier ? (
                            <>
                              <Amount value={v.amount} /> · {v.pool}
                              <small>{pct(v.cost / (d.meta.caps[j] * 100), 4, false)} costs</small>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </Table>
                <p className="caption">
                  Financing and fixed fees as a share of capital, before trading charges.
                </p>
              </details>
            </>
          ) : (
            <p>{result?.error ? 'Decision file unavailable. Close to retry.' : 'Loading decision…'}</p>
          )}
        </div>
      </div>
    </dialog>
  )
}
