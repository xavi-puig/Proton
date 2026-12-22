import { useEffect, useRef, useState } from 'react'
import { EVENTS, type Msg, type State, type Version } from './flow.ts'
import type { Vault } from './rules.ts'

const VERSIONS: [Version, string][] = [
  ['three', 'Three fixes'], ['lists', 'Plain lists'], ['three-no-offer', 'Three fixes, no paid message'],
]

const METRICS: [string, string][] = [
  ['Primary', 'Free-to-paid conversion within 60 days of import. Expected to rise.'],
  ['Leading', 'New importers who complete at least one fix in 7 days.'],
  ['Guardrails', '30-day retention of free users, uninstalls, dismissals of the paid message, support contacts and refunds.'],
]
const time = (at: number) => new Date(at).toLocaleTimeString('en-GB')

/** The case for the idea, plus controls for whoever is running the demo or the user test. Not part of the app being shown. */
export function Presenter({ s, send, vaults }: { s: State; send: (m: Msg) => void; vaults: Vault[] }) {
  const [copied, setCopied] = useState('')
  const counts = EVENTS.map(e => `${e}: ${s.counts[e] ?? 0}`)
  const lines = s.log.map(e => `${time(e.at)} ${e.name}`)
  const box = useRef<HTMLOListElement>(null)
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight) }, [s.log.length])
  const copy = () => navigator.clipboard.writeText([`version: ${s.version}`, `vault: ${s.start.name}`, '', ...lines, '', ...counts].join('\n'))
    .then(() => setCopied('Copied'), () => setCopied('Copy was blocked. Select the text instead.'))
  const row = 'flex min-h-11 items-center gap-3'
  const btn = 'min-h-11 rounded-xl border border-ink/30 bg-white px-4 font-medium'
  return (
    <section aria-label="About this prototype" className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold leading-tight text-balance">Three fixes first: where to start after import</h2>
        <p><b>Hypothesis.</b> New free users stall after import because the app tells them everything that's wrong and not where to start. If it gives them three fixes in order, and mentions the paid plan only when it would make a fix easier, free-to-paid conversion will rise, because they've felt the product work before they're asked to pay.</p>
        <p><b>We'd be wrong if</b> people complete fixes and still convert at the control rate. That would mean security progress isn't what they pay for.</p>
      </div>
      <fieldset>
        <legend className="font-semibold">Vault</legend>
        {vaults.map(v => (
          <label key={v.id} className="flex gap-3 py-1.5">
            <input type="radio" name="vault" className="mt-1 size-5 shrink-0 accent-door" checked={s.start.id === v.id} onChange={() => send({ type: 'reset', vault: v })} />
            <span>{v.name}{s.start.id === v.id && <span className="block text-sm text-soft">{v.about}</span>}</span>
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend className="font-semibold">Version</legend>
        {VERSIONS.map(([id, name]) => (
          <label key={id} className={row}>
            <input type="radio" name="version" className="size-5 shrink-0 accent-door" checked={s.version === id} onChange={() => send({ type: 'reset', version: id })} />{name}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <button className={btn} onClick={() => send({ type: 'reset' })}>Start again</button>
        <button className={btn} onClick={() => send({ type: 'skip-week' })}>Skip a week</button>
        <p className="w-full text-sm text-soft">Day {s.day}. The paid message shows at most once in 7 days.</p>
      </div>
      <div>
        <h3 className="mb-1 font-semibold">Metrics</h3>
        <dl className="flex flex-col gap-2">
          {METRICS.map(([k, v]) => <div key={k}><dt className="inline font-medium">{k}: </dt><dd className="inline">{v}</dd></div>)}
        </dl>
      </div>
      <div>
        <h3 className="font-semibold">Event log</h3>
        <p className="text-sm text-soft">What a user test would record. The server would get only the totals, never a site or a login.</p>
        <ol ref={box} tabIndex={0} aria-label="Event log" className="my-2 h-32 overflow-y-auto rounded-xl border border-ink/15 bg-white p-3 text-sm tabular-nums">
          {lines.length ? lines.map((l, i) => <li key={i}>{l}</li>) : <li className="text-soft">{s.diagnostics ? 'Nothing yet. Tap Import.' : 'Usage sharing is off, so nothing is recorded.'}</li>}
        </ol>
        <h4 className="text-sm font-medium">Totals</h4>
        <ul className="text-sm tabular-nums">{counts.map(c => <li key={c}>{c}</li>)}</ul>
        <label className={row}>
          <input type="checkbox" className="size-5 accent-door" checked={s.diagnostics} onChange={e => send({ type: 'diagnostics', on: e.target.checked })} />Share usage counts
        </label>
        <button className={btn} onClick={copy}>Copy log</button>
        <p role="status" className="text-sm text-soft">{copied}</p>
      </div>
      <p className="text-sm text-soft">Unsolicited concept, built from public info. Sites and logins are made up.</p>
    </section>
  )
}
