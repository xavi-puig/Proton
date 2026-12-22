import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import { doneTitle, fixSteps, fixTitle, fixWhy } from './copy.ts'
import { init, update, type Msg, type State } from './flow.ts'
import { Presenter } from './Presenter.tsx'
import { freeWay, isDone, plainLists, rankFixes, type Fix, type Vault } from './rules.ts'
import data from './vaults.json'

export const vaults = data as Vault[]
type Send = (m: Msg) => void
type P = { s: State; send: Send }

const siteOf = (s: State, f: Fix) => s.vault.logins.find(l => l.id === f.loginId)!

export function App() {
  const [s, send] = useReducer(update, vaults[0], v => init(v))
  const [panel, setPanel] = useState(false)
  return (
    <div className="h-full min-[700px]:flex min-[700px]:items-center min-[700px]:justify-center min-[700px]:gap-8 min-[700px]:overflow-auto min-[700px]:p-4">
      <main className="relative flex h-full flex-col overflow-hidden bg-white min-[700px]:h-[844px] min-[700px]:max-h-full min-[700px]:min-h-[640px] min-[700px]:w-[390px] min-[700px]:shrink-0 min-[700px]:rounded-[44px] min-[700px]:shadow-[0_0_0_10px_#0c2229,0_30px_60px_-20px_#0c222988]">
        <Phone s={s} send={send} />
        <button onClick={() => setPanel(true)} className="absolute right-3 top-3 min-h-11 rounded-full bg-deep/70 px-4 text-sm font-medium text-white min-[700px]:hidden">Demo</button>
      </main>
      <div className={`${panel ? 'fixed inset-0 z-10 overflow-auto bg-white p-5' : 'hidden'} min-[700px]:static min-[700px]:order-first min-[700px]:block min-[700px]:max-h-full min-[700px]:w-64 min-[700px]:overflow-y-auto min-[700px]:bg-transparent min-[700px]:p-1 min-[900px]:w-88`}>
        <button onClick={() => setPanel(false)} className="mb-4 min-h-11 rounded-full bg-ink px-5 font-medium text-white min-[700px]:hidden">Back to the app</button>
        <Presenter s={s} send={send} vaults={vaults} />
      </div>
    </div>
  )
}

function Phone({ s, send }: P) {
  const key = `${s.screen}-${s.current?.loginId ?? ''}-${s.current?.action ?? ''}`
  switch (s.screen) {
    case 'import': return <Import key={s.vault.id + s.version} s={s} send={send} />
    case 'home': return <Home key={key} s={s} send={send} />
    case 'lists': return <Lists key={key} s={s} send={send} />
    case 'fix': return <FixScreen key={key} s={s} send={send} />
    case 'done': return <Done key={key} s={s} send={send} />
  }
}

/** Moves focus to the new screen's title, so keyboard and screen reader users follow along. */
function Title({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => ref.current?.focus({ preventScroll: true }), [])
  return <h1 ref={ref} tabIndex={-1} className={`text-[32px] font-bold leading-[1.08] tracking-tight text-balance ${className}`}>{children}</h1>
}

const Primary = ({ onClick, children, disabled }: { onClick: () => void; children: ReactNode; disabled?: boolean }) =>
  <button onClick={onClick} disabled={disabled} className="min-h-14 w-full rounded-2xl bg-coral px-5 text-lg font-semibold text-ink disabled:opacity-60">{children}</button>

const Quiet = ({ onClick, children }: { onClick: () => void; children: ReactNode }) =>
  <button onClick={onClick} className="min-h-12 w-full rounded-2xl px-5 font-medium text-door underline underline-offset-4">{children}</button>

/** A door edge seen from the side: one bolt per fix, sliding into the frame when the fix is done. */
function Bolts({ done }: { done: boolean[] }) {
  const gap = 200 / (done.length + 1)
  return (
    <svg viewBox="0 0 390 200" className="block w-full shrink-0" role="img" aria-label={`${done.filter(Boolean).length} of ${done.length} bolts shut`}>
      <rect width="390" height="200" fill="#082d37" />
      <rect width="196" height="200" fill="#17606f" />
      <rect x="184" width="12" height="200" fill="#0f4552" />
      <rect x="232" width="158" height="200" fill="#0f4552" />
      <rect x="232" width="8" height="200" fill="#1d6f80" />
      {done.map((on, i) => {
        const y = gap * (i + 1)
        return (
          <g key={i}>
            <rect x="232" y={y - 15} width="60" height="30" rx="4" fill="#051d24" />
            <g className="bolt" style={{ transform: `translateX(${on ? 76 : 0}px)` }} fill={on ? '#ff7a59' : '#c9d8dc'}>
              <rect x="30" y={y - 11} width="178" height="22" rx="5" />
              <rect x="30" y={y + 3} width="178" height="8" rx="4" fill="#082d37" opacity=".22" />
              <circle cx="54" cy={y} r="17" />
              <circle cx="54" cy={y} r="8" fill="#082d37" opacity=".25" />
            </g>
            <rect x="152" y={y - 17} width="16" height="34" rx="3" fill="#0b3843" />
          </g>
        )
      })}
    </svg>
  )
}

function Import({ s, send }: P) {
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!busy) return
    const t = setTimeout(() => send({ type: 'imported' }), 1100)
    return () => clearTimeout(t)
  }, [busy, send])
  return (
    <section className="flex h-full flex-col overflow-auto bg-deep text-white">
      <Bolts done={[false, false, false]} />
      <div className="flex flex-1 flex-col gap-4 p-6 pb-8">
        <p className="text-lg font-semibold text-steel">Latch</p>
        <Title>Bring your passwords over from your browser</Title>
        <p className="text-lg leading-snug text-steel">{s.vault.logins.length} logins found. They stay on this phone, and so does every check we run on them.</p>
        <div className="mt-auto"><Primary disabled={busy} onClick={() => setBusy(true)}>{busy ? 'Importing…' : `Import ${s.vault.logins.length} logins`}</Primary></div>
        <p className="text-sm text-steel">Sample data. There are no real sites or passwords here.</p>
      </div>
    </section>
  )
}

function Home({ s, send }: P) {
  const done = s.plan.map(f => isDone(s.vault, f))
  const next = s.plan.find((_, i) => !done[i])
  const more = rankFixes(s.vault).length > 0
  const n = s.plan.length
  if (!n) return (
    <section className="flex h-full flex-col">
      <Bolts done={[true, true, true]} />
      <div className="flex flex-1 flex-col gap-4 p-6">
        <Title>{s.vault.logins.length ? 'Nothing needs fixing' : 'No logins yet'}</Title>
        <p className="text-lg text-soft">{s.vault.logins.length ? 'We checked every login and found nothing to change today.' : 'Import from your browser and we will show you where to start.'}</p>
      </div>
    </section>
  )
  return (
    <section className="flex h-full flex-col overflow-auto">
      <Bolts done={done} />
      <div className="flex flex-1 flex-col gap-4 p-5 pb-6">
        <Title>{!next ? (n === 1 ? 'That one is done' : `All ${n} done`) : done.some(Boolean) ? `${done.filter(Boolean).length} of ${n} done` : n === 1 ? 'Start with this one' : `Start with these ${n === 2 ? 'two' : 'three'}`}</Title>
        <ol className="flex flex-col">
          {s.plan.map((f, i) => {
            const l = siteOf(s, f)
            return (
              <li key={f.loginId + f.action} className="border-b border-line last:border-0">
                <button disabled={done[i]} onClick={() => send({ type: 'open', fix: f })} className="flex w-full items-start gap-3 py-3 text-left disabled:cursor-default">
                  <span aria-hidden className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full font-semibold ${done[i] ? 'bg-coral' : f === next ? 'bg-ink text-white' : 'bg-line'}`}>{done[i] ? '✓' : i + 1}</span>
                  <span className="min-w-0">
                    <span className="block text-lg font-semibold leading-snug">{fixTitle(f, l)}</span>
                    <span className="block text-soft">{done[i] ? 'Done' : fixWhy(f, l, s.vault)}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <div className="mt-auto">
          {next && <Primary onClick={() => send({ type: 'open', fix: next })}>{done.some(Boolean) ? 'Do the next one' : 'Do the first one'}</Primary>}
          {!next && more && <Primary onClick={() => send({ type: 'next-three' })}>Show what comes next</Primary>}
          {!next && !more && <p className="text-lg text-soft">Nothing else needs you today.</p>}
          <Quiet onClick={() => send({ type: 'goto', screen: 'lists' })}>See the full lists</Quiet>
        </div>
      </div>
    </section>
  )
}

function Lists({ s, send }: P) {
  const lists = plainLists(s.vault)
  const [open, setOpen] = useState(-1)
  return (
    <section className="flex h-full flex-col overflow-auto">
      <header className="bg-door p-5 pt-16 text-white">
        {s.version !== 'lists' && <button onClick={() => send({ type: 'goto', screen: 'home' })} className="-mt-10 mb-2 min-h-11 font-medium underline underline-offset-4">Back</button>}
        <Title>Password health</Title>
      </header>
      <div className="flex-1 px-5 pb-6">
        {lists.map(({ title, fixes }, i) => (
          <div key={title} className="border-b border-line">
            <button aria-expanded={open === i} disabled={!fixes.length} onClick={() => setOpen(open === i ? -1 : i)} className="flex min-h-16 w-full items-center justify-between gap-3 text-left text-lg font-semibold disabled:font-normal disabled:text-soft">
              {title}<span className="text-2xl tabular-nums">{fixes.length}</span>
            </button>
            {open === i && <ul className="pb-3">
              {fixes.map(f => (
                <li key={f.loginId}><button onClick={() => send({ type: 'open', fix: f })} className="flex min-h-12 w-full items-center justify-between rounded-xl bg-[#eef4f5] px-4 mb-1.5 text-left">
                  {siteOf(s, f).site}<span aria-hidden className="text-soft">›</span>
                </button></li>
              ))}
            </ul>}
          </div>
        ))}
      </div>
    </section>
  )
}

function FixScreen({ s, send }: P) {
  const f = s.current!
  const l = siteOf(s, f)
  return (
    <section className="flex h-full flex-col overflow-auto">
      <header className="bg-door p-5 pt-6 text-white">
        <button onClick={() => send({ type: 'goto', screen: s.from })} className="mb-3 min-h-11 font-medium underline underline-offset-4">Back</button>
        <Title>{fixTitle(f, l)}</Title>
        <p className="mt-3 text-lg leading-snug text-steel">{fixWhy(f, l, s.vault)}</p>
      </header>
      <div className="flex flex-1 flex-col gap-5 p-5 pb-8">
        <ol className="flex flex-col gap-4">
          {fixSteps(f, l).map((t, i) => (
            <li key={t} className="flex gap-3 text-lg leading-snug"><span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-line font-semibold">{i + 1}</span><span className="pt-0.5">{t}</span></li>
          ))}
        </ol>
        <p className="rounded-2xl bg-[#e3eef0] p-4 font-medium">{freeWay(f)}</p>
        <div className="mt-auto">
          <Primary onClick={() => send({ type: 'complete' })}>I've done this</Primary>
          <p className="mt-3 text-center text-sm text-soft">Prototype: nothing opens or changes on another site.</p>
        </div>
      </div>
    </section>
  )
}

function Done({ s, send }: P) {
  const f = s.current!
  const l = siteOf(s, f)
  const [opened, setOpened] = useState(false)
  const lists = s.from === 'lists'
  const now = s.plan.map(p => isDone(s.vault, p))
  // Start with this fix's bolt open, then let it slide shut.
  const [shut, setShut] = useState(false)
  useEffect(() => { const t = setTimeout(() => setShut(true), 150); return () => clearTimeout(t) }, [])
  const bolts = lists ? [shut] : now.map((d, i) => d && (shut || s.plan[i] !== f))
  const left = now.filter(d => !d).length
  return (
    <section className="flex h-full flex-col overflow-auto">
      <Bolts done={bolts} />
      <div className="flex flex-1 flex-col gap-4 p-5 pb-6">
        <Title>{doneTitle(f, l)}</Title>
        {!lists && <p className="text-lg text-soft">{left ? `${now.length - left} of ${now.length} done.` : 'That was the last one on your list.'}</p>}
        {s.offer && (
          <aside className="overflow-hidden rounded-2xl border border-line" aria-label="Two ways to carry on">
            <div className="p-4"><h2 className="font-semibold">Free way</h2><p>{s.offer.free}</p></div>
            <div className="border-t border-line p-4"><h2 className="font-semibold">With the paid plan</h2><p>{s.offer.paid}</p></div>
            {opened
              ? <p role="status" className="border-t border-line bg-[#e3eef0] p-4">The plan page would open here. The prototype has no payments.</p>
              : <div className="grid grid-cols-2 border-t border-line font-medium text-door">
                  <button onClick={() => send({ type: 'offer', choice: 'dismissed' })} className="min-h-12 border-r border-line px-2">Keep the free way</button>
                  <button onClick={() => { setOpened(true); send({ type: 'offer', choice: 'opened' }) }} className="min-h-12 px-2">See the paid plan</button>
                </div>}
          </aside>
        )}
        <div className="mt-auto"><Primary onClick={() => send({ type: 'goto', screen: s.from })}>{lists ? 'Back to the lists' : left ? 'Back to my list' : 'Finish'}</Primary></div>
      </div>
    </section>
  )
}

