import { Activity, ChartNoAxesCombined, Rows3, BookOpen, Calculator } from 'lucide-react'
import type { Desk } from '../types/data'
import { money, segs, segments, stamp } from '../lib/format'
import { Toggle } from './UI'
const routes = [
  ['live', 'Live Desk', Activity],
  ['benchmark', 'Benchmark', ChartNoAxesCombined],
  ['explorer', 'IPO Explorer', Rows3],
  ['rules', 'Rule Line', BookOpen],
  ['calculator', 'Calculator', Calculator],
] as const
export function CapitalSelector({ desk: d }: { desk: Desk }) {
  return (
    <div className="capital">
      <span>Account</span>
      <Toggle
        options={segs}
        value={d.seg}
        label={(s) => segments[s]}
        onChange={(s) => d.setCap(segs.indexOf(s) * 3 + (d.cap % 3))}
      />
      <select aria-label="Account capital" value={d.cap} onChange={(e) => d.setCap(+e.target.value)}>
        {segs.map((s, j) => (
          <optgroup key={s} label={segments[s]}>
            {d.meta.caps.slice(j * 3, j * 3 + 3).map((n, i) => (
              <option key={n} value={j * 3 + i}>
                {money(n)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  )
}
export function TopBar({ desk: d, page }: { desk: Desk; page: string }) {
  const meta = d.meta
  const fresh = Date.now() - Date.parse(d.live.generated_at) < 28 * 3600 * 1000
  return (
    <header>
      <div className="utility">
        <div className="wrap identity">
          <div className="research">
            <span>
              <b>IPOSage Research Desk</b> ·{' '}
            </span>
            {meta.n_eval} Evaluated HK IPOs ({meta.start.slice(0, 4)}–{meta.end.slice(0, 4)}) ·{' '}
            {meta.history} History (2019–21)
          </div>
          <div className="status">
            <span className={'signal ' + (fresh ? 'fresh' : '')}>
              <i />
              {fresh ? 'Live feed' : 'Feed snapshot'}
            </span>
            <span>Updated {stamp(d.live.generated_at)}</span>
            <a href="#/rules">Active Rules: HKEX 2025 Reform</a>
          </div>
        </div>
      </div>
      <div className="wrap navline">
        <a href="#/live" className="brand">
          <img src="mark.svg" alt="" width="29" height="29" />
          IPOSage
        </a>
        <nav>
          {routes.map(([id, title, Icon]) => (
            <a key={id} aria-current={page === id ? 'page' : undefined} href={'#/' + id}>
              <Icon size={16} />
              {title}
            </a>
          ))}
        </nav>
        <CapitalSelector desk={d} />
      </div>
    </header>
  )
}
