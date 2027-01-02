// Signing in and out, and the token that says who a request is from. The only file that uses
// supabase-js, which keeps people signed in and renews their token, in every tab.

import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'

export type SignIn =
  | { state: 'checking' }
  /** The email is blank only while a sign-in from earlier waits for an internet connection. */
  | { state: 'in'; email: string }
  /** `ended` means it stopped by itself, such as when the account was removed. */
  | { state: 'out'; ended: boolean }

/** Set while someone signs out on purpose, so that every tab can tell it from an ended sign-in. */
const LEFT_ON_PURPOSE = 'accountable-signed-out'

const { auth } = createClient(
  import.meta.env.SUPABASE_URL,
  import.meta.env.SUPABASE_PUBLISHABLE_KEY,
  { auth: { storageKey: 'accountable-sign-in', detectSessionInUrl: false } },
)

let current: SignIn = { state: 'checking' }
const listeners = new Set<() => void>()

function change(next: SignIn) {
  if (JSON.stringify(next) === JSON.stringify(current)) return
  current = next
  listeners.forEach((tell) => tell())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useSignIn = () => useSyncExternalStore(subscribe, () => current)

auth.onAuthStateChange((event, session) => {
  if (session) {
    // Perhaps signed in again from another tab, so an earlier sign-out no longer counts.
    leaving = false
    change({ state: 'in', email: session.user.email ?? '' })
  } else if (event === 'SIGNED_OUT' && current.state !== 'out') {
    change({ state: 'out', ended: !leftOnPurpose() })
  }
  // supabase-js can't be used from in here, so this waits until it has finished.
  else if (event === 'INITIAL_SESSION') setTimeout(() => void checkForEarlierSignIn())
})

/** With no connection, a sign-in that needs renewing looks like none at all. */
async function checkForEarlierSignIn() {
  const { data, error } = await auth.getSession()
  if (current.state !== 'checking') return
  if (data.session) change({ state: 'in', email: data.session.user.email ?? '' })
  else if (isAuthRetryableFetchError(error)) change({ state: 'in', email: '' })
  else change({ state: 'out', ended: false })
}

const WRONG_DETAILS = "That email and password don't match an account."
const NO_SERVICE =
  "Can't reach the sign-in service. Check your internet connection, then try again."

/** Returns why it didn't work, or null if it did. */
export async function signIn(email: string, password: string): Promise<string | null> {
  const { error } = await auth.signInWithPassword({ email: email.trim(), password })
  if (!error) {
    rememberLeaving(false)
    return null
  }
  const isRefusal = error.status !== undefined && error.status >= 400 && error.status < 500
  const isTooMany = error.status === 429
  return isRefusal && !isTooMany ? WRONG_DETAILS : NO_SERVICE
}

/** Signs out of this browser only, in all its tabs. Works without a connection. */
export async function signOut() {
  rememberLeaving(true)
  await auth.signOut({ scope: 'local' })
}

/** The token to send with a request, or null if nobody is signed in. Fails with no connection. */
export async function currentToken(): Promise<string | null> {
  const { data, error } = await auth.getSession()
  if (isAuthRetryableFetchError(error)) throw error
  return data.session?.access_token ?? null
}

/** A newer token than the one the server refused. Null means that the sign-in has ended. */
export async function renewToken(refused: string): Promise<string | null> {
  // Another request, or another tab, may have renewed it already.
  const latest = await currentToken()
  if (latest !== refused) return latest
  const { data, error } = await auth.refreshSession()
  if (data.session) return data.session.access_token
  if (isAuthRetryableFetchError(error)) throw error
  const newest = await currentToken()
  if (newest !== null && newest !== refused) return newest
  await endSignIn()
  return null
}

/** For a sign-in that the server no longer accepts. */
export const endSignIn = () => auth.signOut({ scope: 'local' })

// If the browser won't store it, other tabs may say that the sign-in ended by itself.
let leaving = false

function rememberLeaving(isLeaving: boolean) {
  leaving = isLeaving
  try {
    if (isLeaving) localStorage.setItem(LEFT_ON_PURPOSE, 'yes')
    else localStorage.removeItem(LEFT_ON_PURPOSE)
  } catch {
    // See above.
  }
}

function leftOnPurpose() {
  try {
    return leaving || localStorage.getItem(LEFT_ON_PURPOSE) !== null
  } catch {
    return leaving
  }
}
