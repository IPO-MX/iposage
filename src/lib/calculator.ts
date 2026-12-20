import type { Order } from '../types/data'
export const regimes = [
  'Pre-reform PN18',
  '2025 Mechanism A',
  '2025 Mechanism B',
  'Chapter 18C',
] as const
export type Inputs = {
  rule: number
  fixed: number
  offer: number
  demand: number
  ret: number
  early: boolean
}
const purchase = 0.010085,
  sale = 0.003
export function calculate(input: Inputs, capital: number, menu?: Order[]) {
  const { rule, fixed, offer, demand, ret, early } = input
  const initial = [10, 5, fixed, 5][rule]
  const clawbacks = [
    [
      [15, 30],
      [50, 40],
      [100, 50],
    ],
    [
      [15, 15],
      [50, 25],
      [100, 35],
    ],
    [],
    [
      [10, 10],
      [50, 20],
    ],
  ]
  const share = clawbacks[rule].reduce((p, [limit, x]) => (demand >= limit ? x : p), initial)
  const fill = Math.min(1, share / (demand * initial))
  const maximum = (offer * 1e6 * initial) / 200
  const rows = [0, 1, 5, 10].map((tier, i) => {
    const original = menu?.[i]
    const amount = original?.amount ?? Math.min(maximum, (capital * tier) / (1 + purchase))
    const pool = tier === 0 ? '—' : amount <= 5000000 ? 'A' : 'B'
    const allocated =
      original?.allocation != null ? (capital * original.allocation) / 100 : amount * fill
    const interest = early && tier > 1 ? (amount * (1 - 1 / tier) * 0.0398 * 7) / 365 : 0
    const cost = interest + (tier === 0 ? 0 : tier === 1 ? (early ? 50 : 0) : 100)
    const fees = (v: number) => cost + allocated * (purchase + sale * (1 + v / 100))
    const pnl = (v: number) => (100 * ((allocated * v) / 100 - fees(v))) / capital
    const be = allocated ? (100 * (purchase + sale + cost / allocated)) / (1 - sale) : null
    return { tier, pool, amount, allocated, fees: fees(ret), pnl, be }
  })
  return { initial, share, fill, rows }
}
