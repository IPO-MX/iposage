import { useState, useEffect } from 'react'
import { load, refreshLive } from './lib/dataClient'
import { segs } from './lib/format'
import type { Dataset, Desk, IPO, Prospective } from './types/data'
import { TopBar } from './components/TopBar'
import { DecisionDrawer } from './components/DecisionDrawer'
import { LiveDeskView } from './views/LiveDeskView'
import { BenchmarkView } from './views/BenchmarkView'
import { ExplorerView } from './views/ExplorerView'
import { RuleLineView } from './views/RuleLineView'
import { CalculatorView, presetAccounts } from './views/CalculatorView'
const pages = {
  live: LiveDeskView,
  benchmark: BenchmarkView,
  explorer: ExplorerView,
  rules: RuleLineView,
  calculator: CalculatorView,
}
export default function App() {
  const [data, set] = useState<Dataset>(),
    [failed, fail] = useState(false),
    [account, change] = useState(0),
    [presetCap, setPresetCap] = useState<number | null>(presetAccounts[0]),
    [route, go] = useState(location.hash),
    [selected, inspect] = useState<IPO | Prospective>()
  useEffect(() => {
    load()
      .then(set)
      .catch(() => fail(true))
    const onHash = () => {
      go(location.hash)
      setPresetCap(presetAccounts[0])
      inspect(undefined)
      window.scrollTo(0, 0)
    }
    addEventListener('hashchange', onHash)
    const timer = setInterval(
      () =>
        refreshLive()
          .then((live) => set((d) => d && { ...d, live }))
          .catch(() => {}),
      300000,
    )
    return () => {
      removeEventListener('hashchange', onHash)
      clearInterval(timer)
    }
  }, [])
  if (!data)
    return (
      <main className="wrap py-12">
        <h1>IPOSage</h1>
        {failed ? (
          <button onClick={() => location.reload()}>Data unavailable. Retry</button>
        ) : (
          'Loading research data…'
        )}
      </main>
    )
  const [, id, code] = route.split('/')
  const page = Object.hasOwn(pages, id) ? (id as keyof typeof pages) : 'live'
  const View = pages[page]
  // Both selectors show the scenario account. Only manual choices persist across pages.
  const cap = page === 'calculator' ? (presetCap ?? account) : account
  const setCap = (next: number) => {
    setPresetCap(null)
    change(next)
  }
  const desk: Desk = { ...data, cap, setCap, seg: segs[Math.floor(cap / 3)], inspect }
  const m = data.meta
  return (
    <>
      <TopBar page={page} desk={desk} />
      <main className="wrap">
        <View desk={desk} code={code} setPresetCap={setPresetCap} />
      </main>
      <footer className="wrap">
        <span>
          {m.version} · {m.n_eval} IPOs ({m.start.slice(0, 4)} – {m.end.slice(0, 7)}) · {m.history}{' '}
          history (2019–21) · Six-method protocol
        </span>
        <span>
          Academic research prototype for evaluation and reproducibility. Not investment advice.
        </span>
      </footer>
      {selected && <DecisionDrawer desk={desk} record={selected} close={() => inspect(undefined)} />}
    </>
  )
}
