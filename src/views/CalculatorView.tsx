import { useState } from 'react'
import type { Desk } from '../types/data'
import { useDetail } from '../lib/dataClient'
import { regimes, calculate, type Inputs } from '../lib/calculator'
import { money, num, pct, ticker } from '../lib/format'
import { Panel, Heading, Table, TierBadge, Return, Amount, Toggle } from '../components/UI'
import { LinePlot } from '../components/charts/LinePlot'
export const presetAccounts = [3, 0, null, null] as const
function Range({
  label,
  value,
  min,
  max,
  step = 1,
  display,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  display: string
  onChange: (v: number) => void
}) {
  return (
    <label>
      <span>
        {label}
        <b>{display}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      />
    </label>
  )
}
export function CalculatorView({
  desk: d,
  setPresetCap,
}: {
  desk: Desk
  setPresetCap: (index: number | null) => void
}) {
  const [axis, setAxis] = useState('full')
  const zoom = axis === 'zoom'
  const [preset, pick] = useState(0),
    [edit, set] = useState<Partial<Inputs>>({})
  const codes = ['09606', '03881']
  const ipo = d.index.find((r) => r.code === codes[preset])
  const result = useDetail(ipo)
  const detail = result?.data
  const study = d.cases.find((c) => c.code === ipo?.code)
  const settings: Inputs = {
    rule: [0, 3, 0, 2][preset],
    fixed: 10,
    offer: detail ? Number(detail.card.offering.global_offer_hkd_m) : preset === 2 ? 800 : 2500,
    demand: study?.finalDemand ?? (preset === 2 ? 1.5 : 350),
    ret: ipo ? ipo.ret * 100 : preset === 2 ? -15 : 60,
    early: preset === 2,
    ...edit,
  }
  const replay = !!ipo && !['demand', 'offer', 'fixed', 'rule'].some((k) => k in edit)
  const change = (patch: Partial<Inputs>) => set({ ...edit, ...patch })
  const { rule, fixed, offer, demand, ret, early } = settings
  const cap = d.meta.caps[d.cap]
  const { initial, share, fill, rows } = calculate(
    settings,
    cap * 10000,
    replay ? detail?.menu[d.cap] : undefined,
  )
  const palette = ['#536b92', '#258675', '#0f5132']
  const zone = Math.max(...rows.map((r) => r.be ?? 0))
  const min = zoom ? -10 : ret < -40 ? -60 : -40
  const max = zoom ? 15 : Math.max(100, Math.ceil((ret + 15) / 20) * 20)
  const step = zoom ? 0.1 : 1
  const tick = zoom ? 5 : 20
  const index = (value: number) => (value - min) / step
  const losses = rows.filter((r) => r.tier && r.pnl(ret) < 0)
  const trap = ret > 0 && losses.length > 0
  const crossing = rows[2].pool === 'A' && rows[3].pool === 'B'
  const insight = trap
    ? 'Despite a ' +
      pct(ret, 2) +
      ' close, ' +
      losses.map((r) => r.tier + '×').join(' / ') +
      ' still ' +
      (losses.length === 1 ? 'loses' : 'lose') +
      ' money after costs.'
    : crossing
      ? '5× stays in Pool A. At 10×, the order exceeds HK$5M and enters Pool B.'
      : rows[3].pool === 'A'
        ? 'All orders stay in Pool A. The 10× order is within the HK$5M ceiling.'
        : 'Both 5× and 10× exceed HK$5M and enter Pool B.'
  const labels = [
    '9606.HK · Pool crossing',
    '3881.HK · Chapter 18C',
    '2022–23 · Cold offer',
    '2025 reform · Hot offer',
  ]
  return (
    <>
      <Heading title="Allotment & leverage">
        Explore the impact of demand, pool assignment and financing on first-day net payoffs.
      </Heading>
      <div className="presets">
        {labels.map((v, i) => (
          <button
            key={v}
            aria-pressed={preset === i}
            onClick={() => {
              pick(i)
              set({})
              setPresetCap(presetAccounts[i])
              setAxis('full')
            }}
          >
            {v}
            <small>{i < 2 ? 'Historical menu' : 'Illustrative scenario'}</small>
          </button>
        ))}
      </div>
      <div className="calcgrid">
        <Panel
          title="Scenario inputs"
          action={
            <button className="link" onClick={() => set({})}>
              Reset
            </button>
          }
        >
          <div className="inputs">
            <Range
              label="Account capital"
              value={d.cap}
              min={0}
              max={8}
              display={money(cap)}
              onChange={d.setCap}
            />
            <div className="capbuttons">
              {d.meta.caps.map((v, i) => (
                <button key={v} aria-pressed={d.cap === i} onClick={() => d.setCap(i)}>
                  {(v / 100).toFixed(1)}M
                </button>
              ))}
            </div>
            <label>
              Rule regime
              <select value={rule} onChange={(e) => change({ rule: +e.target.value })}>
                {regimes.map((v, i) => (
                  <option key={v} value={i}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            {rule === 2 && (
              <Range
                label="Fixed public share"
                value={fixed}
                min={10}
                max={60}
                display={fixed + '%'}
                onChange={(v) => change({ fixed: v })}
              />
            )}
            <Range
              label="Global offer"
              value={offer}
              min={50}
              max={20000}
              step={0.1}
              display={'HK$' + num(offer) + 'M'}
              onChange={(v) => change({ offer: v })}
            />
            <Range
              label="Public demand"
              value={Math.log(demand)}
              min={Math.log(0.5)}
              max={Math.log(1000)}
              step={0.001}
              display={num(demand, 2) + '×'}
              onChange={(v) => change({ demand: Math.round(Math.exp(v) * 100) / 100 })}
            />
            <Range
              label="First-day return"
              value={ret}
              min={-50}
              max={150}
              step={0.1}
              display={pct(ret, 2)}
              onChange={(v) => change({ ret: v })}
            />
            <label>
              Financing
              <select value={Number(early)} onChange={(e) => change({ early: !!+e.target.value })}>
                <option value="0">Post-FINI · 0% APR</option>
                <option value="1">Pre-FINI · 3.98% APR × 7 days</option>
              </select>
              <small>HK$100 margin · HK${early ? 50 : 0} cash fee</small>
            </label>
          </div>
        </Panel>
        <div>
          {ipo && !detail ? (
            <p className="pad">
              {result?.error ? 'Historical menu unavailable' : 'Loading historical menu…'}
            </p>
          ) : (
            <>
              <Panel
                title="Application payoffs"
                sub={
                  replay
                    ? ticker(ipo!.code) + ' · Published menu and expected allotments'
                    : 'Projected average fill · Equal demand across pools'
                }
                action={<span className="tag ok">{replay ? 'Historical fills' : 'Simulation'}</span>}
              >
                <div className="strip">
                  <div>
                    Public share
                    <b>
                      {initial}% → {share}%
                    </b>
                  </div>
                  <div>
                    Public tranche<b>HK${num((offer * share) / 100)}M</b>
                  </div>
                  <div>
                    Pool A / B<b>50% / 50%</b>
                  </div>
                  <div>
                    Average fill estimate<b>{pct(fill * 100, 2, false)}</b>
                  </div>
                </div>
                <div className={'insight' + (trap ? ' trap' : '')} role="status">
                  <b>{trap ? 'Break-even trap' : crossing ? 'Pool B crossing' : 'Pool assignment'}</b>
                  {insight}
                </div>
                <Table
                  head={[
                    'Tier',
                    'Application',
                    'Pool',
                    'Allotted HK$',
                    'Total costs',
                    'Break-even',
                    'Net P&L',
                  ]}
                >
                  {rows.map((r) => (
                    <tr key={r.tier}>
                      <td>
                        <TierBadge tier={r.tier} />
                      </td>
                      <td>{r.tier > 0 ? <Amount value={r.amount} /> : '—'}</td>
                      <td>
                        {r.pool === 'B' ? <span className="tag warn">Pool B crossing</span> : r.pool}
                      </td>
                      <td>{r.tier > 0 ? num(r.allocated, 0) : '—'}</td>
                      <td>{r.tier > 0 ? num(r.fees, 2) : '—'}</td>
                      <td>{pct(r.be, 2)}</td>
                      <td>
                        <Return value={r.pnl(ret)} d={3} />
                      </td>
                    </tr>
                  ))}
                </Table>
                <p className="caption">
                  {replay
                    ? 'Change the offer, demand or rules to simulate proportional fills. Changing the close or fees retains published allotments.'
                    : 'Orders are capped at one original pool. Proportional estimates omit lot rounding and priority allocations.'}{' '}
                  Orders above HK$5M enter Pool B.
                </p>
              </Panel>
              <Panel
                title="Payoff sensitivity"
                className="sensitivity"
                sub="Net P&L (% of capital) by first-day return"
                action={
                  <Toggle
                    options={['full', 'zoom']}
                    value={axis}
                    onChange={setAxis}
                    label={(mode) => (mode === 'full' ? 'Full range' : 'Break-even zoom (−10% to +15%)')}
                  />
                }
              >
                <div className="chart">
                  <div className="legend">
                    {rows.slice(1).map((r, i) => (
                      <span key={r.tier}>
                        <i style={{ background: palette[i] }} />
                        {r.tier}×
                      </span>
                    ))}
                    <span>
                      <i style={{ background: '#f6c3bd' }} />
                      {zoom
                        ? 'Loss zone · 0% to ' +
                          pct(Math.min(max, zone), 2) +
                          ' · Break-even points marked by tier'
                        : 'Positive close with a loss on at least one tier'}
                    </span>
                  </div>
                  <LinePlot
                    aria="Payoff sensitivity across first-day returns"
                    height={245}
                    series={rows.slice(1).map((r, i) => ({
                      label: r.tier + '×',
                      color: palette[i],
                      data: Array.from({ length: index(max) + 1 }, (_, j) => r.pnl(min + j * step)),
                      zero:
                        zoom && r.be != null
                          ? { at: index(r.be), label: r.tier + '× ' + pct(r.be, 2) }
                          : undefined,
                      dash: i === 1 ? '5 3' : undefined,
                      weight: i === 2 ? 2.4 : 1.7,
                    }))}
                    labels={Array.from({ length: (max - min) / tick + 1 }, (_, j) => {
                      const value = min + j * tick
                      return [index(value), value + '%']
                    })}
                    title={(v) => 'First close ' + pct(min + v * step, zoom ? 1 : 0)}
                    marker={
                      ret >= min && ret <= max
                        ? { at: index(ret), label: 'Close ' + pct(ret) }
                        : undefined
                    }
                    bands={[
                      { start: index(0), end: index(Math.min(max, zone)), label: '', fill: '#f6c3bd' },
                    ]}
                  />
                </div>
                <p className="caption">
                  Among {d.meta.positive} positive debuts, {d.meta.trap} produced a cash gain and a 10×
                  loss for HK$0.3M. The highest break-even here is {pct(zone, 2)}.
                </p>
                <details>
                  <summary>Calculation and assumptions</summary>
                  <div className="pad">
                    <p>
                      Estimated fill is the final public share divided by the initial share and the
                      demand multiple, capped at 100%. Both pools receive half of supply. The simulation
                      assumes equal demand and full placement, with no discretionary reallocation.
                    </p>
                    <p>
                      Net payoff equals allotted value times the close return less purchase charges of
                      1.0085%, sale charges of 0.3% of proceeds, fixed fees and loan interest. Break-even
                      solves for zero net payoff. The chart covers {min}% to +{max}%.
                    </p>
                  </div>
                </details>
              </Panel>
            </>
          )}
        </div>
      </div>
    </>
  )
}
