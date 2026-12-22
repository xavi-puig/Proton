import { reuseCount, type Fix, type Login, type Vault } from './rules.ts'

// All explanations are fixed text.
export const fixTitle = (f: Fix, l: Login) => ({
  password: `Change your ${l.site} password`,
  '2fa': `Turn on 2FA for ${l.site}`,
  alias: `Hide your email from ${l.site}`,
})[f.action]

export function fixWhy(f: Fix, l: Login, v: Vault): string {
  const others = reuseCount(v, l) - 1
  const also = `${others} other ${others === 1 ? 'login uses' : 'logins use'} the same password.`
  switch (f.reason) {
    case 'compromised': return 'This password is in a known breach, so other people may have it.'
    case 'reused-key': return l.category === 'email'
      ? `${also} Your email can reset almost every other account.`
      : `${also} If one of them leaks, your bank login is exposed.`
    case 'no-2fa': return 'Right now the password is all anyone needs to get in.'
    case 'reused': return `${also} If one leaks, they all do.`
    case 'weak': return 'This password is short or easy to guess.'
    case 'exposed-email': return 'This shop has your real address. An alias forwards to you and can be switched off.'
  }
}

export const fixSteps = (f: Fix, l: Login): string[] => ({
  password: [`Open ${l.site} and go to its password settings.`, 'Paste the new password we made for you.', 'Come back here. The new one is already saved.'],
  '2fa': [`Open ${l.site} and find two-factor or 2-step sign-in.`, 'Scan the code with the free authenticator app.', `Type the 6 digits back into ${l.site}.`],
  alias: ['Copy the new alias we made for you.', `Open ${l.site} and change your account email to it.`, 'Confirm the message that arrives in your inbox.'],
})[f.action]

export const doneTitle = (f: Fix, l: Login) => ({
  password: `${l.site} has its own password now`,
  '2fa': `${l.site} now asks for a code too`,
  alias: `${l.site} no longer has your email`,
})[f.action]
