// Writes the four demo vaults. Run with `npm run data`.
import { writeFileSync } from 'node:fs'
import { filler, login, vault } from './build-vault.ts'

const imported = { has2fa: false, hiddenEmail: false }

const vaults = [
  vault('typical', [
    login('Postwren Mail', 'email', { ...imported, password: 'shared-a' }),
    login('Marrow Bank', 'bank', imported),
    ...filler(82, i => ({
      ...imported, supports2fa: i % 3 === 0, weak: i % 9 === 4,
      ...(i < 5 ? { password: 'shared-a' } : i > 60 && i < 68 ? { password: 'shared-b' } : {}),
    })),
  ], { name: 'Typical import', about: '84 logins. One password shared by email and five other sites.' }),
  vault('breach', [
    login('Postwren Mail', 'email', { hiddenEmail: false }),
    login('Marrow Bank', 'bank', imported),
    login('Tallow Outdoor', 'shopping', { ...imported, password: 'leaked' }),
    ...filler(43, i => ({
      ...imported, supports2fa: i % 4 === 0, weak: i % 11 === 5,
      ...(i === 1 ? { password: 'leaked' } : i > 20 && i < 24 ? { password: 'shared-a' } : {}),
    })),
  ], { name: 'Known breach', about: '46 logins. One password is already in a breach.', compromised: ['leaked'], aliasesUsed: 2 }),
  vault('tidy', [
    login('Postwren Mail', 'email', { hiddenEmail: false }),
    login('Marrow Bank', 'bank', { hiddenEmail: false }),
    ...filler(18, i => ({ supports2fa: false, has2fa: false, weak: i === 5, hiddenEmail: i > 3 })),
  ], { name: 'Nearly tidy', about: '20 logins. One weak password, two shops with the real email.', aliasesUsed: 7 }),
  vault('heavy', [
    login('Postwren Mail', 'email', { ...imported, password: 'shared-a' }),
    login('Quillbox Mail', 'email', imported),
    login('Marrow Bank', 'bank', { ...imported, password: 'shared-b' }),
    login('Fennel Savings', 'bank', imported),
    ...filler(146, i => ({
      ...imported, supports2fa: i % 3 === 0, weak: i % 6 === 1,
      ...(i % 5 === 0 ? { password: 'shared-a' } : i % 7 === 0 ? { password: 'shared-b' } : {}),
    })),
  ], { name: 'Heavy user', about: '150 logins, a lot to fix, and all 10 free aliases used.', aliasesUsed: 10 }),
]

writeFileSync(new URL('../src/vaults.json', import.meta.url), JSON.stringify(vaults, null, 1) + '\n')
console.log(vaults.map(v => `${v.name}: ${v.logins.length} logins`).join('\n'))
