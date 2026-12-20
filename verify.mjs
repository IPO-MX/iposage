import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const dist = process.argv.includes('--dist')
const forbidden =
  /[\u3000-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]|10[.]123[.]|[/](users|data|home|volumes)[/]|overlea[f]|clau[d]e|co[d]ex|gp[t][-_ ]?[456]|qw[e]n|universit[y] of|[.]edu\b|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i
function scan(file) {
  if (statSync(file).isDirectory()) return readdirSync(file).forEach((s) => scan(join(file, s)))
  const text = readFileSync(file, 'utf8')
  assert(!forbidden.test(text), 'Release scan failed in ' + file)
  if (file.endsWith('.json')) {
    const decoded = JSON.parse(text, (_, v) => {
      if (typeof v === 'number') assert(Number.isFinite(v))
      return v
    })
    assert(!forbidden.test(JSON.stringify(decoded)), 'Encoded text in ' + file)
  }
}
for (const item of dist
  ? ['dist']
  : [
      'src',
      'public',
      'index.html',
      'vite.config.ts',
      'package.json',
      'package-lock.json',
      'tsconfig.json',
    ])
  scan(item)
const root = join(dist ? 'dist' : 'public', 'data')
const read = (name) => JSON.parse(readFileSync(join(root, name + '.json'), 'utf8'))
const meta = read('meta'),
  index = read('ipos_index'),
  b = read('benchmark')
const hash = (s) => createHash('sha256').update(s).digest('hex')
assert.equal(hash(readFileSync(join(root, 'benchmark.json'))), meta.benchmark_sha256)
assert.equal(index.length, meta.n_eval)
assert.equal(new Set(index.map((r) => r.code)).size, meta.n_eval)
assert.equal(b.F2_cumulative.length, index.length)
const details = {}
for (const [period, n] of Object.entries(meta.periods)) {
  const chunk = read(join('ipo_details', period))
  assert.equal(Object.keys(chunk).length, n)
  details[period] = chunk
}
for (const row of index) {
  const v = details[row.period][row.code]
  assert.equal(v.passes.length, 3)
  assert(v.passes.every((p) => p.reason && p.tiers.length === 9))
  assert.equal(v.menu.length, 9)
  row.tiers.forEach((tier, i) => {
    assert.equal(tier, v.passes.map((p) => p.tiers[i]).sort((x, y) => x - y)[1])
    assert.equal(v.menu[i].find((x) => x.tier === tier).pnl, row.pnl[i])
  })
}
for (const r of b.T2_main) {
  if (r.segment === 'Avg') continue
  const start = 'SML'.indexOf(r.segment) * 3
  const sum = index.reduce(
    (t, x) =>
      t + details[x.period][x.code].pnl[r.method].slice(start, start + 3).reduce((a, c) => a + c) / 3,
    0,
  )
  assert(Math.abs(r.all - sum) < 1e-4)
}
const live = read('live')
for (const r of live.recent_cohort) assert(['EVALUATION_COHORT', 'RECENT_EXTENSION'].includes(r.status))
for (const row of [...live.ongoing, ...live.prospective_settled]) {
  assert(['LIVE_PRELIMINARY', 'LIVE_SEALED', 'LIVE_SETTLED'].includes(row.status))
  if (row.status === 'LIVE_PRELIMINARY') {
    assert(!row.sha256)
    continue
  }
  assert.equal(hash(row.payload), row.sha256)
  const payload = JSON.parse(row.payload)
  for (const k of ['ipo_id', 'decision_time_utc', 'card', 'menu', 'passes', 'median_tiers'])
    assert.deepEqual(payload[k], row[k])
  assert(Date.parse(row.sealed_at) <= Date.parse(row.cutoff) - 7200000)
}
console.log('Release checks passed for ' + index.length + ' decisions')
