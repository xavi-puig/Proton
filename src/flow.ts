import { applyFix, isDone, offerFor, pickFixes, type Fix, type Offer, type Vault } from './rules.ts'

/** A: plain lists (today's pattern). B: three fixes. C: three fixes, never a paid message. */
export type Version = 'lists' | 'three' | 'three-no-offer'

// Counts only. An event has a name and nothing else, so a site or an item has nowhere to go.
export const EVENTS = ['import_finished', 'fix_started', 'fix_completed', 'offer_shown', 'offer_opened', 'offer_dismissed'] as const
export type EventName = (typeof EVENTS)[number]
/** The log on the demo screen: when, and which event. It never leaves the page. */
export interface LogEntry { at: number; name: EventName }
export type Counts = Partial<Record<EventName, number>>

export type Screen = 'import' | 'home' | 'lists' | 'fix' | 'done'
export interface State {
  version: Version
  start: Vault
  vault: Vault
  screen: Screen
  plan: Fix[]
  current: Fix | null
  /** Where the open fix was started, so Back returns there. */
  from: 'home' | 'lists'
  offer: Offer | null
  day: number
  lastOfferDay: number | null
  diagnostics: boolean
  counts: Counts
  log: LogEntry[]
}

export type Msg =
  | { type: 'reset'; vault?: Vault; version?: Version }
  | { type: 'imported' }
  | { type: 'open'; fix: Fix }
  | { type: 'complete' }
  | { type: 'goto'; screen: 'home' | 'lists' }
  | { type: 'next-three' }
  | { type: 'offer'; choice: 'opened' | 'dismissed' }
  | { type: 'skip-week' }
  | { type: 'diagnostics'; on: boolean }

export const OFFER_GAP_DAYS = 7

export function init(vault: Vault, version: Version = 'three', diagnostics = true): State {
  return {
    version, start: vault, vault, screen: 'import', plan: [], current: null, from: 'home',
    offer: null, day: 0, lastOfferDay: null, diagnostics, counts: {}, log: [],
  }
}

const count = (s: State, name: EventName): State =>
  s.diagnostics ? {
    ...s,
    counts: { ...s.counts, [name]: (s.counts[name] ?? 0) + 1 },
    log: [...s.log, { at: Date.now(), name }],
  } : s

export function update(s: State, m: Msg): State {
  switch (m.type) {
    case 'reset':
      return init(m.vault ?? s.start, m.version ?? s.version, s.diagnostics)
    case 'imported':
      return count({
        ...s, plan: pickFixes(s.vault), screen: s.version === 'lists' ? 'lists' : 'home',
      }, 'import_finished')
    case 'open':
      return count({ ...s, current: m.fix, screen: 'fix', from: s.screen === 'lists' ? 'lists' : 'home' }, 'fix_started')
    case 'complete': {
      if (s.screen !== 'fix' || !s.current || isDone(s.vault, s.current)) return s
      const vault = applyFix(s.vault, s.current)
      const due = s.lastOfferDay === null || s.day - s.lastOfferDay >= OFFER_GAP_DAYS
      const offer = s.version === 'three' && due ? offerFor(vault, s.current) : null
      const done = count({ ...s, vault, offer, screen: 'done' }, 'fix_completed')
      return offer ? count({ ...done, lastOfferDay: s.day }, 'offer_shown') : done
    }
    case 'goto':
      return { ...s, screen: m.screen, current: null, offer: null }
    case 'next-three':
      return { ...s, plan: pickFixes(s.vault), screen: 'home', current: null, offer: null }
    case 'offer':
      return count(m.choice === 'dismissed' ? { ...s, offer: null } : s, m.choice === 'opened' ? 'offer_opened' : 'offer_dismissed')
    case 'skip-week':
      return { ...s, day: s.day + OFFER_GAP_DAYS }
    case 'diagnostics':
      return { ...s, diagnostics: m.on, counts: m.on ? s.counts : {}, log: m.on ? s.log : [] }
  }
}
