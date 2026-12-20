import { type ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { num, pct, ticker, tone } from '../lib/format'
import type { Issuer } from '../types/data'
export function TierBadge({ tier }: { tier: number }) {
  return (
    <span className={'tier t' + tier}>
      {tier}× {tier === 0 ? 'Skip' : tier === 1 ? 'Cash' : 'Margin'}
    </span>
  )
}
export function Vote({ count }: { count: number }) {
  const title =
    count === 3
      ? '3/3 unanimous across passes'
      : count === 2
        ? '2/3 majority at median tier'
        : '1/3 three-way split across passes; median tier selected'
  return (
    <span className={count === 3 ? 'vote' : 'vote split'} title={title}>
      {count}/3
    </span>
  )
}
export function Return({ value, d = 2 }: { value?: number; d?: number }) {
  return <span className={'numeric ' + tone(value)}>{pct(value, d)}</span>
}
export function Stock({ row }: { row: Issuer }) {
  return (
    <span className="stock">
      <span>{ticker(row.code)}</span>
      <b>{row.name}</b>
    </span>
  )
}
export function Panel({
  title,
  sub,
  action,
  children,
  className = '',
}: {
  title: string
  sub?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={'panel ' + className}>
      <div className="head">
        <div>
          <h2>{title}</h2>
          {sub && <p>{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
export function Table({
  head,
  groupHead,
  children,
  className = '',
}: {
  head: ReactNode[]
  groupHead?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div className="scroll">
      <table className={className}>
        <thead>
          {groupHead}
          <tr>
            {head.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
export function Link({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a className="link" href={'#/' + to}>
      {children}
      <ArrowUpRight size={14} />
    </a>
  )
}
export function Toggle<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly T[]
  value: T
  onChange: (v: T) => void
  label?: (v: T) => ReactNode
}) {
  return (
    <div className="toggle">
      {options.map((o) => (
        <button type="button" key={o} aria-pressed={value === o} onClick={() => onChange(o)}>
          {label ? label(o) : o}
        </button>
      ))}
    </div>
  )
}
export function Amount({ value }: { value: number }) {
  return <>HK${num(value / 1e6, 3)}M</>
}
export function Heading({
  title,
  children,
  action,
}: {
  title: string
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
      {action}
    </div>
  )
}
