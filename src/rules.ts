// The ranking rules. Fixed, on-device, no AI. Everything here is a pure function.

export type Category = 'email' | 'bank' | 'shopping' | 'other'

/** A synthetic login. There are no passwords anywhere: `password` is only a token, and equal tokens mean "reused". */
export interface Login {
  id: string
  site: string
  category: Category
  password: string
  weak: boolean
  supports2fa: boolean
  has2fa: boolean
  /** True when this login uses an alias instead of the person's real email address. */
  hiddenEmail: boolean
}

export interface Vault {
  id: string
  name: string
  about: string
  logins: Login[]
  /** Password tokens known to be in a breach. */
  compromised: string[]
  aliasesUsed: number
}

export type Reason = 'compromised' | 'reused-key' | 'no-2fa' | 'reused' | 'weak' | 'exposed-email'
export type Action = 'password' | '2fa' | 'alias'
export interface Fix { loginId: string; action: Action; reason: Reason }

export const ALIAS_LIMIT = 10
const RANK: Reason[] = ['compromised', 'reused-key', 'no-2fa', 'reused', 'weak', 'exposed-email']
const CATEGORY_RANK: Category[] = ['email', 'bank', 'shopping', 'other']

const isKey = (l: Login) => l.category === 'email' || l.category === 'bank'
export const isCompromised = (v: Vault, l: Login) => v.compromised.includes(l.password)
export const reuseCount = (v: Vault, l: Login) => v.logins.filter(o => o.password === l.password).length
export const aliasesLeft = (v: Vault) => Math.max(0, ALIAS_LIMIT - v.aliasesUsed)
const missing2fa = (l: Login) => l.supports2fa && !l.has2fa

/** A login has at most one password fix, for its most serious reason. */
function passwordReason(v: Vault, l: Login): Reason | null {
  if (isCompromised(v, l)) return 'compromised'
  if (reuseCount(v, l) > 1) return isKey(l) ? 'reused-key' : 'reused'
  return l.weak ? 'weak' : null
}

/** Every fix the rules know about, most important first. */
export function rankFixes(v: Vault): Fix[] {
  const found = v.logins.flatMap(l => {
    const fixes: Fix[] = []
    const reason = passwordReason(v, l)
    if (reason) fixes.push({ loginId: l.id, action: 'password', reason })
    if (isKey(l) && missing2fa(l)) fixes.push({ loginId: l.id, action: '2fa', reason: 'no-2fa' })
    // Only suggested while a free alias is left, so the free way is always real.
    if (l.category === 'shopping' && !l.hiddenEmail && aliasesLeft(v) > 0)
      fixes.push({ loginId: l.id, action: 'alias', reason: 'exposed-email' })
    return fixes.map(fix => ({ fix, l, reuse: reuseCount(v, l) }))
  })
  // Ties: email, bank, shopping, other; then the most widely reused password; then site name.
  return found.sort((a, b) =>
    RANK.indexOf(a.fix.reason) - RANK.indexOf(b.fix.reason)
    || CATEGORY_RANK.indexOf(a.l.category) - CATEGORY_RANK.indexOf(b.l.category)
    || b.reuse - a.reuse
    || (a.l.site < b.l.site ? -1 : 1)).map(x => x.fix)
}

export function applyFix(v: Vault, fix: Fix): Vault {
  const logins = v.logins.map(l => {
    if (l.id !== fix.loginId) return l
    if (fix.action === 'password') return { ...l, password: `new-${l.id}`, weak: false }
    if (fix.action === '2fa') return { ...l, has2fa: true }
    return { ...l, hiddenEmail: true }
  })
  return { ...v, logins, aliasesUsed: v.aliasesUsed + (fix.action === 'alias' ? 1 : 0) }
}

/** Pick one, assume it's done, pick the next. This stops one fix from making another in the list pointless. */
export function pickFixes(v: Vault, n = 3): Fix[] {
  const picked: Fix[] = []
  for (let now = v; picked.length < n;) {
    const [next] = rankFixes(now)
    if (!next) break
    picked.push(next)
    now = applyFix(now, next)
  }
  return picked
}

export function isDone(v: Vault, fix: Fix): boolean {
  const l = v.logins.find(x => x.id === fix.loginId)!
  if (fix.action === 'password') return passwordReason(v, l) === null
  return fix.action === '2fa' ? l.has2fa : l.hiddenEmail
}

/** The plain lists used as the comparison version. Sorted by name, so the order gives no hint about what matters. */
export function plainLists(v: Vault): { title: string; fixes: Fix[] }[] {
  const byName = [...v.logins].sort((a, b) => (a.site < b.site ? -1 : 1))
  const pick = (action: Action, reason: Reason, test: (l: Login) => boolean) =>
    byName.filter(test).map(l => ({ loginId: l.id, action, reason }))
  return [
    { title: 'Compromised passwords', fixes: pick('password', 'compromised', l => isCompromised(v, l)) },
    { title: 'Reused passwords', fixes: pick('password', 'reused', l => reuseCount(v, l) > 1) },
    { title: 'Weak passwords', fixes: pick('password', 'weak', l => l.weak) },
    { title: 'Missing 2FA', fixes: pick('2fa', 'no-2fa', missing2fa) },
  ]
}

export interface Offer { free: string; paid: string }

/** What the paid plan adds to a fix, or null where it adds nothing. Password changes never get an offer. */
export function offerFor(v: Vault, fix: Fix): Offer | null {
  const l = v.logins.find(x => x.id === fix.loginId)!
  if (fix.action === 'password' || isCompromised(v, l)) return null
  if (fix.action === '2fa') return {
    free: 'Keep your codes in the free authenticator app. It works with every login.',
    paid: 'Codes are stored next to the password and filled in for you.',
  }
  const left = aliasesLeft(v)
  return {
    free: left > 0 ? `You have ${left} of ${ALIAS_LIMIT} free aliases left.` : `Your ${ALIAS_LIMIT} free aliases keep working.`,
    paid: 'Unlimited aliases, so every shop can get its own.',
  }
}

export const freeWay = (fix: Fix): string => ({
  password: 'Free. Changing a password never needs a paid plan.',
  '2fa': 'Free, with the authenticator app.',
  alias: `Free. Uses one of your ${ALIAS_LIMIT} free aliases.`,
})[fix.action]
