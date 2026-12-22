// Level 1 eval: `npm run eval`. Exits 1 unless every vault passes.
import { cases, type Case } from './cases.ts'
import { EVENTS, init, OFFER_GAP_DAYS, update, type State } from '../src/flow.ts'
import { aliasesLeft, freeWay, isDone, pickFixes } from '../src/rules.ts'

function check({ vault, expect }: Case): string[] {
  const bad: string[] = []
  const must = (ok: boolean, msg: string) => { if (!ok) bad.push(msg) }

  const got = pickFixes(vault).map(f => `${f.action}:${f.loginId}:${f.reason}`)
  must(JSON.stringify(got) === JSON.stringify(expect), `picked ${JSON.stringify(got)}, expected ${JSON.stringify(expect)}`)

  // Walk the whole flow twice: all in one day, then with a week between fixes.
  for (const weekly of [false, true]) {
    let s: State = update(init(vault), { type: 'imported' })
    let offers = 0
    for (const fix of s.plan) {
      must(freeWay(fix).startsWith('Free'), `no free way shown for ${fix.action}`)
      if (fix.action === 'alias') must(aliasesLeft(s.vault) > 0, 'alias fix suggested with no free alias left')
      s = update(s, { type: 'open', fix })
      must(s.offer === null, 'offer shown before the fix was completed')
      s = update(s, { type: 'complete' })
      must(isDone(s.vault, fix), `${fix.action} not done after completing it`)
      if (s.offer) {
        offers++
        must(fix.action !== 'password', 'offer shown on a password change')
        must(s.offer.free.length > 0, 'offer shown without the free way')
      }
      const canOffer = fix.action !== 'password' && (weekly || offers === 0)
      if (canOffer) must(s.offer !== null, `offer missing after ${fix.action}`)
      s = update(s, { type: 'goto', screen: 'home' })
      if (weekly) s = update(s, { type: 'skip-week' })
    }
    if (!weekly) must(offers <= 1, `${offers} offers within ${OFFER_GAP_DAYS} days`)

    const log = JSON.stringify([s.counts, s.log]).toLowerCase()
    must(Object.keys(s.counts).every(k => (EVENTS as readonly string[]).includes(k)), 'unknown event in the log')
    must(Object.values(s.counts).every(v => typeof v === 'number'), 'the log holds something other than counts')
    must(s.log.every(e => Object.keys(e).sort().join() === 'at,name'), 'a log entry holds more than a time and a name')
    for (const l of vault.logins)
      must(!log.includes(l.site.toLowerCase()) && !log.includes(l.id), `the log names ${l.site}`)
    must((s.counts.fix_completed ?? 0) === s.plan.length, 'completed count is wrong')
  }

  let off = update(init(vault, 'three', false), { type: 'imported' })
  for (const fix of off.plan) off = update(update(off, { type: 'open', fix }), { type: 'complete' })
  must(Object.keys(off.counts).length === 0 && off.log.length === 0, 'events counted with diagnostics off')
  return [...new Set(bad)]
}

let passed = 0
for (const [i, c] of cases.entries()) {
  const bad = check(c)
  if (!bad.length) passed++
  console.log(`${bad.length ? 'FAIL' : 'pass'}  ${String(i + 1).padStart(2)}  ${c.what} (${c.vault.logins.length} logins)`)
  bad.forEach(b => console.log(`          ${b}`))
}
console.log(`\n${passed} of ${cases.length} passed`)
process.exit(passed === cases.length ? 0 : 1)
