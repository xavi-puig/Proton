// Level 1: 15 synthetic vaults. `expect` is written by hand from the card's rules, not produced by the code.
import { filler, login, vault } from '../scripts/build-vault.ts'
import type { Vault } from '../src/rules.ts'

export interface Case { what: string; vault: Vault; expect: string[] }
const no2fa = { has2fa: false }
const shown = { hiddenEmail: false }

export const cases: Case[] = [
  { what: 'Empty vault', vault: vault('c01', []), expect: [] },
  { what: 'No problems', vault: vault('c02', [login('Mailo', 'email'), login('Bankso', 'bank'), ...filler(20)]), expect: [] },
  {
    what: '150 logins, every kind of problem',
    vault: vault('c03', [
      ...filler(146, i => ({ weak: i % 4 === 0, has2fa: i % 2 === 0, hiddenEmail: false, ...(i % 10 === 1 ? { password: 'r' } : {}) })),
      login('Zinc Forum', 'other', { password: 'leak' }),
      login('Mailo', 'email', { password: 'r' }),
      login('Bankso', 'bank', no2fa),
      login('Shopso', 'shopping'),
    ], { compromised: ['leak'] }),
    expect: ['password:zinc-forum:compromised', 'password:mailo:reused-key', '2fa:bankso:no-2fa'],
  },
  {
    what: '2FA on everywhere',
    vault: vault('c04', [
      login('Bankso', 'bank', { password: 'r' }), login('Forumo', 'other', { password: 'r' }),
      login('Gameso', 'other', { password: 'q' }), login('Radioso', 'other', { password: 'q' }), login('Weako', 'other', { weak: true }),
    ]),
    // Gameso's fix leaves Radioso with a unique password, so weak comes next.
    expect: ['password:bankso:reused-key', 'password:gameso:reused', 'password:weako:weak'],
  },
  {
    what: '10 of 10 aliases used: no alias fix',
    vault: vault('c05', [login('Mailo', 'email', no2fa), login('Shopso', 'shopping', shown), login('Shoppa', 'shopping', shown)], { aliasesUsed: 10 }),
    expect: ['2fa:mailo:no-2fa'],
  },
  {
    what: 'One of each reason, listed backwards: top three only',
    vault: vault('c06', [
      login('Shopso', 'shopping', shown), login('Weako', 'other', { weak: true }),
      login('Reuso', 'other', { password: 'q' }), login('Reusa', 'other', { password: 'q' }),
      login('Bankso', 'bank', no2fa), login('Mailo', 'email', { password: 'r' }), login('Radioso', 'other', { password: 'r' }),
      login('Leako', 'other', { password: 'leak' }),
    ], { compromised: ['leak'] }),
    expect: ['password:leako:compromised', 'password:mailo:reused-key', '2fa:bankso:no-2fa'],
  },
  {
    what: 'Breached password on three logins: email, then bank, then shop',
    vault: vault('c07', [
      login('Shopso', 'shopping', { password: 'leak' }), login('Bankso', 'bank', { password: 'leak' }), login('Mailo', 'email', { password: 'leak', ...no2fa }),
    ], { compromised: ['leak'] }),
    expect: ['password:mailo:compromised', 'password:bankso:compromised', 'password:shopso:compromised'],
  },
  {
    what: 'Email and bank share one password: one change is enough',
    vault: vault('c08', [login('Bankso', 'bank', { password: 'r' }), login('Mailo', 'email', { password: 'r' }), login('Weako', 'other', { weak: true })]),
    expect: ['password:mailo:reused-key', 'password:weako:weak'],
  },
  {
    what: 'Missing 2FA only on other sites: not ranked',
    vault: vault('c09', [login('Mailo', 'email'), login('Forumo', 'other', no2fa), login('Gameso', 'other', no2fa)]),
    expect: [],
  },
  {
    what: "Bank that doesn't support 2FA",
    vault: vault('c10', [login('Bankso', 'bank', { supports2fa: false, has2fa: false }), login('Mailo', 'email', no2fa)]),
    expect: ['2fa:mailo:no-2fa'],
  },
  {
    what: 'Only shops with the real email',
    vault: vault('c11', [login('Shopso', 'shopping', shown), login('Shoppa', 'shopping', shown), login('Shoppe', 'shopping', shown), login('Shopzi', 'shopping', shown)]),
    expect: ['alias:shoppa:exposed-email', 'alias:shoppe:exposed-email', 'alias:shopso:exposed-email'],
  },
  {
    what: '9 of 10 aliases used: one alias fix, then stop',
    vault: vault('c12', [login('Shopso', 'shopping', shown), login('Shoppa', 'shopping', shown)], { aliasesUsed: 9 }),
    expect: ['alias:shoppa:exposed-email'],
  },
  {
    what: 'Weak and reused at once: one password fix, for the reuse',
    vault: vault('c13', [login('Mailo', 'email', { weak: true, password: 'r' }), login('Forumo', 'other', { password: 'r' })]),
    expect: ['password:mailo:reused-key'],
  },
  {
    what: 'Breached email that also lacks 2FA: password first',
    vault: vault('c14', [login('Mailo', 'email', { password: 'leak', ...no2fa }), login('Shopso', 'shopping', shown)], { compromised: ['leak'] }),
    expect: ['password:mailo:compromised', '2fa:mailo:no-2fa', 'alias:shopso:exposed-email'],
  },
  {
    what: 'Two reused groups: the wider one first',
    vault: vault('c15', [
      login('Alpho', 'other', { password: 'q' }), login('Betso', 'other', { password: 'q' }),
      login('Gammo', 'other', { password: 'r' }), login('Delto', 'other', { password: 'r' }), login('Epso', 'other', { password: 'r' }),
      login('Weako', 'other', { weak: true }),
    ]),
    // After Delto, both groups have two logins left, so the order is by name.
    expect: ['password:delto:reused', 'password:alpho:reused', 'password:epso:reused'],
  },
]
