import { useState, Fragment } from 'react'
import { ChevronDown, ChevronRight, ShieldCheck } from 'lucide-react'
import type { Desk } from '../types/data'
import { num, pct, segments } from '../lib/format'
import { Heading, Panel, Table, Return, Link } from '../components/UI'
export function RuleLineView({ desk: d }: { desk: Desk }) {
  const { docs, impact, n } = d.rules
  const [open, set] = useState<number[]>([docs.length - 1])
  const active = docs.filter((r) => !r.proposal)
  const sum = (k: 'correct' | 'n' | 'unanimous') => active.reduce((acc, r) => acc + r[k], 0)
  const guard = docs.find((r) => r.proposal)!
  return (
    <>
      <Heading title="Rule Line" action={<Link to="calculator">Test the rules</Link>}>
        Three independent reads per HKEX document. Majority votes determine the parameters used by the
        calculator.
      </Heading>
      <div className="rulepath">
        {docs.map((v, i) => (
          <button
            key={v.document}
            className={v.proposal ? 'proposal' : ''}
            aria-pressed={open.includes(i)}
            onClick={() => {
              set([i])
              requestAnimationFrame(() =>
                document
                  .getElementById('doc' + i)
                  ?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
              )
            }}
          >
            <small>{v.date}</small>
            <i />
            <b>{v.label}</b>
            <small>{v.document}</small>
          </button>
        ))}
      </div>
      <Panel
        title="Extraction audit"
        sub={
          sum('correct') +
          '/' +
          sum('n') +
          ' fields correct on adopted documents · ' +
          sum('unanimous') +
          '/' +
          sum('n') +
          ' unanimous'
        }
      >
        <Table
          className="ruletable"
          head={[
            'HKEX document',
            'Effective date',
            'Disposition',
            'Fields',
            'Majority correct',
            'Unanimous',
          ]}
        >
          {docs.map((r, i) => {
            const expanded = open.includes(i)
            return (
              <Fragment key={r.document}>
                <tr
                  id={'doc' + i}
                  className={'click ' + (expanded ? 'ours' : '')}
                  onClick={() => set(expanded ? open.filter((j) => j !== i) : [...open, i])}
                >
                  <td>
                    <button aria-expanded={expanded}>
                      {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      {r.document}
                    </button>
                  </td>
                  <td>{r.proposal ? '—' : r.date}</td>
                  <td>
                    <span className={'tag ' + (r.proposal ? 'warn' : 'ok')}>
                      {r.proposal ? 'Excluded' : 'Adopted'}
                    </span>
                  </td>
                  <td>{r.n}</td>
                  <td>
                    {r.correct}/{r.n}
                  </td>
                  <td>
                    {r.unanimous}/{r.n}
                  </td>
                </tr>
                {expanded && (
                  <tr>
                    <td colSpan={6} className="expanded">
                      <div className="ruleDetails">
                        <h3>{r.label} · Extracted parameters</h3>
                        <div className="rulefields">
                          {r.fields.map((f) => (
                            <div key={f.name}>
                              <span>{f.name}</span>
                              <b>{f.value}</b>
                              <span className={f.vote === '3/3' ? 'gain' : 'warn'}>{f.vote}</span>
                            </div>
                          ))}
                        </div>
                        {r.document === 'FINI guide' && (
                          <p>
                            The shorter settlement cycle also reduces the period for which funds are
                            locked. The benchmark uses actual financing days from the offer calendar.
                          </p>
                        )}
                        {r.proposal && (
                          <p>
                            Correctness compares the proposal with the later final rule. No version was
                            activated.
                          </p>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </Table>
        <div className="notice">
          <ShieldCheck size={17} />
          <div>
            <b>Consultation guard</b>
            <p>
              All three reads agreed on {guard.unanimous}/{guard.n} proposal fields. Only {guard.correct}{' '}
              agreed with the final rule. The draft remained inactive until the August 2025 conclusions.
            </p>
          </div>
        </div>
      </Panel>
      <Panel
        title="Cost of stale rules"
        sub={
          'Same ' +
          n +
          ' post-reform IPOs · Current versus pre-reform rules · Position by 20-IPO window rank'
        }
      >
        <Table
          head={[
            'Segment',
            'Current rank',
            'Stale rank',
            'Current P&L',
            'Stale P&L',
            'Change (pp)',
            'Current wins',
          ]}
        >
          {impact.map((r) => (
            <tr key={r.segment} className={r.segment === d.seg ? 'ours' : ''}>
              <td>{segments[r.segment]}</td>
              <td>#{r.current.pos20}</td>
              <td>#{r.old.pos20}</td>
              <td>
                <Return value={r.current.total} d={1} />
              </td>
              <td>
                <Return value={r.old.total} d={1} />
              </td>
              <td className={r.old.total < r.current.total ? 'loss' : 'gain'}>
                {num(r.old.total - r.current.total)}
              </td>
              <td>{pct(r.win, 2, false)}</td>
            </tr>
          ))}
        </Table>
        <p className="caption">
          Win share is the fraction of two-level IPO and pass resamples in which current rules earned
          more than stale rules.
        </p>
      </Panel>
    </>
  )
}
