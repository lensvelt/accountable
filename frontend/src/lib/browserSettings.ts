/** The settings the screens need. Each is named here, so no other can be built in by mistake. */
const NAMES = ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'] as const

/** What `vite.config.ts` builds into the screens, where anyone can read it. */
export function browserSettings(given: Record<string, string | undefined>) {
  const missing = NAMES.filter((name) => !given[name])
  if (missing.length > 0) throw new Error(`The screens need ${missing.join(' and ')}.`)
  if (isSecret(given.SUPABASE_PUBLISHABLE_KEY!)) {
    throw new Error('SUPABASE_PUBLISHABLE_KEY holds a secret key. Use the publishable one.')
  }
  return Object.fromEntries(
    NAMES.map((name) => [`import.meta.env.${name}`, JSON.stringify(given[name])]),
  )
}

/** Supabase has two kinds of secret key. The older one is a token that names its role. */
function isSecret(key: string) {
  if (key.startsWith('sb_secret_')) return true
  const [, claims] = key.split('.')
  if (!claims) return false
  try {
    return JSON.parse(atob(claims.replaceAll('-', '+').replaceAll('_', '/'))).role !== 'anon'
  } catch {
    return false
  }
}
