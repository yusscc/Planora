// shortcut: accounts and salted password hashes live in this browser's localStorage, so this is a demo login, not real security; move sign-in to a server before real users rely on it.
export type Auth = { userId: string; email: string }
type Account = { email: string; userId: string; salt: string; hash: string | null }

const ACCOUNTS_KEY = 'planora.accounts'
const AUTH_KEY = 'planora.auth'
export const DEMO_ACCOUNT: Auth = { email: 'yusif@planora.az', userId: 'usr_yusif' }

// The demo person used to be Leyla; data saved before the rename is moved over when read.
export const renameLegacyDemo = (raw: string) => raw.replaceAll('usr_leyla', 'usr_yusif').replaceAll('leyla@planora.az', 'yusif@planora.az')

export const normalizeEmail = (email: string) => email.trim().toLowerCase()
export const isEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())

function loadAccounts(): Account[] {
  try { return JSON.parse(renameLegacyDemo(localStorage.getItem(ACCOUNTS_KEY) ?? '[]')) as Account[] } catch { return [] }
}
function saveAccounts(accounts: Account[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
}

async function digest(salt: string, password: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${password}`))
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('')
}
const newSalt = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')

export function readAuth(): Auth | null {
  try {
    const value = JSON.parse(renameLegacyDemo(localStorage.getItem(AUTH_KEY) ?? 'null')) as Auth | null
    return value?.userId && value.email ? value : null
  } catch { return null }
}

export function storeAuth(auth: Auth | null) {
  try {
    if (auth) localStorage.setItem(AUTH_KEY, JSON.stringify(auth))
    else localStorage.removeItem(AUTH_KEY)
  } catch { /* stays signed in for this tab only */ }
}

export const findAccount = (email: string) => loadAccounts().find(item => item.email === normalizeEmail(email))
export const accountFor = (userId: string) => loadAccounts().find(item => item.userId === userId)

/** Errors are thrown with i18n keys as messages. */
export async function signUp(email: string, password: string, userId: string): Promise<Auth> {
  if (findAccount(email)) throw new Error('auth.emailTaken')
  const salt = newSalt()
  const account = { email: normalizeEmail(email), userId, salt, hash: await digest(salt, password) }
  saveAccounts([...loadAccounts(), account])
  return { email: account.email, userId }
}

export async function signIn(email: string, password: string): Promise<Auth> {
  const account = findAccount(email)
  if (account && account.hash === null) throw new Error('auth.demoOnly')
  if (!account || account.hash !== await digest(account.salt, password)) throw new Error('auth.invalid')
  return { email: account.email, userId: account.userId }
}

/** The seeded demo user has no password until one is set on the account page. */
export function signInDemo(): Auth {
  if (!findAccount(DEMO_ACCOUNT.email)) saveAccounts([...loadAccounts(), { ...DEMO_ACCOUNT, salt: '', hash: null }])
  const account = findAccount(DEMO_ACCOUNT.email)!
  return { email: account.email, userId: account.userId }
}

export async function changePassword(userId: string, current: string, next: string) {
  const accounts = loadAccounts()
  const account = accounts.find(item => item.userId === userId)
  if (!account) throw new Error('auth.invalid')
  if (account.hash !== null && account.hash !== await digest(account.salt, current)) throw new Error('auth.wrongPassword')
  account.salt = newSalt()
  account.hash = await digest(account.salt, next)
  saveAccounts(accounts)
}
