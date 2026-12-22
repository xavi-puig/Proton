import type { Category, Login, Vault } from '../src/rules.ts'

/** Shorthand for a synthetic login. Defaults are healthy: unique, strong, 2FA on, real email hidden. */
export function login(site: string, category: Category = 'other', over: Partial<Login> = {}): Login {
  const id = site.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return { id, site, category, password: `pw-${id}`, weak: false, supports2fa: true, has2fa: true, hiddenEmail: true, ...over }
}

const START = ['Amber', 'Birch', 'Cobble', 'Drift', 'Ember', 'Fable', 'Gable', 'Hollow', 'Iris', 'Juniper', 'Kettle', 'Lumen', 'Moss', 'Nettle', 'Otter']
const END: [string, Category][] = [
  ['Market', 'shopping'], ['Forum', 'other'], ['Travel', 'other'], ['Shoes', 'shopping'], ['Radio', 'other'],
  ['Recipes', 'other'], ['Tickets', 'other'], ['Books', 'shopping'], ['Fitness', 'other'], ['Games', 'other'],
]

/** Made-up sites, always in the same order. `shape` decides how healthy each one is. */
export function filler(n: number, shape: (i: number, c: Category) => Partial<Login> = () => ({})): Login[] {
  return Array.from({ length: n }, (_, i) => {
    const [end, category] = END[i % END.length]
    const start = START[(i + Math.floor(i / 30)) % START.length]
    return login(`${start} ${end}`, category, shape(i, category))
  })
}

export function vault(id: string, logins: Login[], over: Partial<Vault> = {}): Vault {
  const ids = new Set(logins.map(l => l.id))
  if (ids.size !== logins.length) throw new Error(`Duplicate login in ${id}`)
  return { id, name: id, about: '', logins, compromised: [], aliasesUsed: 0, ...over }
}
