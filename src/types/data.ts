export type Seg = 'S' | 'M' | 'L'
export type Method = 'C' | 'rule' | 'atop' | 'tab' | 'rf' | 'MLP'
export type Competitor = Method | 'judge'
export type Period = '2223' | '2024' | '25pre' | 'postB'
export type Horizon = 10 | 20 | 30
export interface Meta {
  benchmark_sha256: string
  n_eval: number
  history: number
  version: string
  start: string
  end: string
  caps: number[]
  positive: number
  trap: number
  periods: Record<Period, number>
  unidentified: number
  probe: number
  named: number
  both: number
  latestYear: number
  yearCount: number
  yearProbe: number
}
export interface Issuer {
  code: string
  name: string
  listing: string
}
export interface IPO extends Issuer {
  time: string
  period: Period
  regime: string
  margin: number
  ret: number
  theme: string
  probe: boolean
  named: boolean
  tiers: number[]
  agreement: number[]
  calls: number
  pnl: number[]
  best: number[]
  rule: number[]
  tab: number[]
  binaryOnly: boolean
}
export interface Pass {
  tiers: number[]
  p_break: number
  exp_return: number
  turns: number
  tool_calls: number
  seconds: number
  reason: string
  translated?: boolean
}
export interface Order {
  tier: number
  amount: number
  pool: 'A' | 'B' | null
  cost: number
  allocation?: number
  pnl?: number
}
type Value = number | string | boolean | null
export type Fields = Record<string, Value | Record<string, Value>>
export type Card = {
  offering: Fields
  issuer: Fields
  market: Fields
  demand: Fields
  rule_period: string
}
export interface Decision {
  passes: Pass[]
  menu: Order[][]
  card: Card
}
export interface Detail extends Decision {
  pnl: Record<Competitor, number[]>
}
export interface Prospective extends Issuer, Decision {
  ipo_id: string
  decision_time_utc: string
  cutoff: string
  regime: string
  margin: number
  status: 'LIVE_PRELIMINARY' | 'LIVE_SEALED' | 'LIVE_SETTLED'
  median_tiers: number[]
  sealed_at?: string
  sha256?: string
  payload?: string
  ret?: number
  pnl?: number[]
}
export interface Live {
  generated_at: string
  upcoming: (Issuer & { decision: string })[]
  ongoing: Prospective[]
  prospective_settled: Prospective[]
  recent_cohort: { code: string; status: 'RECENT_EXTENSION' | 'EVALUATION_COHORT' }[]
}
type WindowStats = Record<`k${Horizon}`, number>
export type Score = Record<Period | 'all', number> & {
  segment: Seg | 'Avg'
  method: Competitor
} & Record<`k${Horizon}`, number | null>
export type Curve = { date: string; time: string; regime: string } & Record<`${Seg}_${Method}`, number>
type Metrics<T extends string> = Record<`${T}_${Seg}`, number>
export type Position = {
  segment: Seg
  group: string
  method: string
  total: number
  pos_total: number
} & WindowStats &
  Record<`pos${Horizon}`, number>
type Probe = {
  year: string
  n: number | null
  base: number | null
  named: number | null
  masked: number | null
  auc_named: number
  auc_masked: number
  auc_margin: number
}
export interface Behavior {
  runs: number
  effort: Record<
    string,
    {
      n_ipo: number
      calls_med: number
      calls_q1: number
      calls_q3: number
      turns_med: number
      tok_med: number
    }
  >
  agree: Record<string, { tier: number; apply: number }>
  topics: Record<string, { applied: number; skipped: number; all: number }>
  tools: Record<string, number>[]
}
export interface Benchmark {
  T2_main: Score[]
  T3_ablations: ({ variant: string } & Metrics<'rank' | 'total' | 'delta'>)[]
  T1_RM: ({ block: string; method: string } & Metrics<'rank' | 'total'>)[]
  T4_unrecognized: ({ method: Method } & Metrics<'rank' | 'total'>)[]
  profitable_windows: ({ method: string; k: Horizon; pool: string } & Record<Seg, number>)[]
  T6_risk: ({ method: string } & Metrics<'lose' | 'worst' | 'drawdown' | 'N5' | 'apply'>)[]
  T7_robust: ({ condition: string } & Metrics<'rank' | 'total'>)[]
  T8_removal: {
    mode: string
    drop: number
    segment: Seg
    C_total: number
    C_position: number
    pos20: number
    C_k20: number
    first: number
    best_total: string
    baseline_total: number
  }[]
  T9_periods: Position[]
  details: Position[]
  T9_block: ({ segment: Seg; k: Horizon } & Record<Exclude<Method, 'C'>, number>)[]
  T10_market: ({ period: string; n: number; margin: number; rho: number } & Record<Seg, number>)[]
  T10_gaps: ({ period: string; method: string } & Record<`gap_${Seg}`, number | null>)[]
  T11_recognition: ({ method: string } & Metrics<'unidentified' | '2268' | 'other'>)[]
  F2_cumulative: Curve[]
  F3_bootstrap: ({ scheme: string; segment: Seg; method: Method } & Record<
    `rank${1 | 2 | 3 | 4 | 5 | 6}`,
    number
  >)[]
  pass_resample: { segment: Seg; first_pct: number }[]
  top10: ({ method: Method } & Record<Seg, number>)[]
  fc_probe: Probe[]
  recall: number
  behavior: Behavior
}
export interface Case {
  finalDemand: number
  code: string
  title: string
  summary: string
  outcome: string
  caveat: string
  steps: [string, string, string][]
  quotes: string[]
}
export interface Rules {
  n: number
  docs: {
    document: string
    date: string
    label: string
    n: number
    correct: number
    unanimous: number
    proposal: boolean
    fields: { name: string; value: string; vote: string }[]
  }[]
  impact: { segment: Seg; current: Position; old: Position; win: number }[]
}
export interface Dataset {
  meta: Meta
  live: Live
  index: IPO[]
  bench: Benchmark
  cases: Case[]
  rules: Rules
}
export interface Desk extends Dataset {
  cap: number
  setCap: (index: number) => void
  seg: Seg
  inspect: (record: IPO | Prospective) => void
}
