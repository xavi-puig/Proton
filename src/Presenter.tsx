import { useState } from 'react'
import { EVENTS, type Msg, type State, type Version } from './flow.ts'
import type { Vault } from './rules.ts'

const VERSIONS: [Version, string][] = [
  ['three', 'Three fixes'], ['lists', 'Plain lists'], ['three-no-offer', 'Three fixes, no paid message'],
]

/** Controls for whoever is running the demo or the user test. Not part of the app being shown. */
export function Presenter({ s, send, vaults }: { s: State; send: (m: Msg) => void; vaults: Vault[] }) {
  const [copied, setCopied] = useState('')
  const counts = EVENTS.map(e => `${e}: ${s.counts[e] ?? 0}`)
  const copy = () => navigator.clipboard.writeText([`version: ${s.version}`, `vault: ${s.start.name}`, ...counts].join('\n'))
    .then(() => setCopied('Copied'), () => setCopied('Copy was blocked. Select the text instead.'))
  const row = 'flex min-h-11 items-center gap-3'
  const btn = 'min-h-11 rounded-xl border border-ink/30 bg-white px-4 font-medium'
  return (
    <section aria-label="Demo controls" className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-bold">Three fixes first</h2>
        <p className="text-sm text-soft">Unsolicited concept, built from public info. Made-up data.</p>
      </div>
      <fieldset>
        <legend className="font-semibold">Vault</legend>
        {vaults.map(v => (
          <label key={v.id} className="flex gap-3 py-1.5">
            <input type="radio" name="vault" className="mt-1 size-5 shrink-0 accent-door" checked={s.start.id === v.id} onChange={() => send({ type: 'reset', vault: v })} />
            <span>{v.name}<span className="block text-sm text-soft">{v.about}</span></span>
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
        <h3 className="font-semibold">What the server would get</h3>
        <label className={row}>
          <input type="checkbox" className="size-5 accent-door" checked={s.diagnostics} onChange={e => send({ type: 'diagnostics', on: e.target.checked })} />Share usage counts
        </label>
        <ul className="mb-2 text-sm tabular-nums">{counts.map(c => <li key={c}>{c}</li>)}</ul>
        <button className={btn} onClick={copy}>Copy counts</button>
        <p role="status" className="text-sm text-soft">{copied}</p>
      </div>
    </section>
  )
}
