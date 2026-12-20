import type { Benchmark, Seg, Method, Period } from '../types/data'
export const segments: Record<Seg, string> = { S: 'Small', M: 'Medium', L: 'Large' }
export const segs = Object.keys(segments) as Seg[]
export const periods: Record<Period, string> = {
  '2223': '2022–23',
  '2024': '2024',
  '25pre': '2025 pre',
  postB: 'Post-reform',
}
export const periodKeys: Period[] = ['2223', '2024', '25pre', 'postB']
export const methods: Method[] = ['C', 'tab', 'rf', 'rule', 'atop', 'MLP']
export const names: Record<string, string> = {
  C: 'IPOSage',
  tab: 'TabICLv2',
  rf: 'Random forest',
  rule: 'Public rule',
  atop: 'Group-A max',
  MLP: 'MLP',
  judge: 'LLM direct',
  RM: 'IPOSage + RM',
  once: 'One call, same information',
  codepair_R1: 'Code recipe A',
  codepair_R2: 'Code recipe B',
  notext: 'No prospectus text',
  nocard11: 'No issuer fields',
  noreview: 'No self-check',
  nomacro: 'No macro data',
  fix1: 'Fixed cash (1×)',
  fix2: 'Fixed 5× margin',
  fix3: 'Fixed 10× margin',
}
export const colors: Record<Method, string> = {
  C: '#0F5132',
  tab: '#2563EB',
  rf: '#7C3AED',
  rule: '#D97706',
  atop: '#64748B',
  MLP: '#94A3B8',
}
export const bands = ['<1', '1–3', '3–10', '10–50', '50–200', '≥200']
export const band = (x: number) => bands[[1, 3, 10, 50, 200, Infinity].findIndex((y) => x < y)]
export const ticker = (code: string) => Number(code).toString().padStart(4, '0') + '.HK'
export const money = (cap: number) => 'HK$' + (cap / 100).toFixed(1) + 'M'
export function num(n: number, d = 1) {
  return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
}
export const multiple = (n: number) => num(n, n >= 100 ? 0 : n >= 1 ? 1 : 2) + '×'
export function pct(n: number | undefined | null, d = 1, signed = true) {
  if (n == null) return '—'
  const x = Number(n.toFixed(d))
  return (x > 0 && signed ? '+' : '') + num(x, d) + '%'
}
export const tone = (n?: number) => (!n ? '' : n > 0 ? 'gain' : 'loss')
export function stamp(s: string, utc = false) {
  return (
    new Date(new Date(s.replace(' ', 'T')).getTime() + (utc ? 0 : 8 * 3600000))
      .toISOString()
      .slice(0, 16)
      .replace('T', ' ') + (utc ? ' UTC' : ' HKT')
  )
}
export const date = (s: string) => stamp(s).slice(0, 10)
export function stats(bench: Benchmark, seg: Seg) {
  const rows = bench.T2_main.filter((r) => r.segment === seg && r.method !== 'judge')
  const c = rows.find((r) => r.method === 'C')!
  return {
    c,
    rank: 1 + rows.filter((r) => r.k20! < c.k20!).length,
    base: rows.filter((r) => r.method !== 'C').sort((a, b) => b.all - a.all)[0],
    profit: bench.profitable_windows.find((r) => r.pool === 'Main' && r.method === 'C' && r.k === 20)![
      seg
    ],
  }
}
