// These use the real supabase-js, with a made-up Supabase behind it.
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'

vi.unmock('./signIn')

const NINA = 'nina.hart@example.com'
const SAVED_AS = 'accountable-sign-in'
const HOUR = 3600

type Reply = { status?: number; body?: unknown }
type Call = { address: string; body: Record<string, string> }

let calls: Call[]
let answer: (call: Call) => Reply

const seconds = () => Math.floor(Date.now() / 1000)

const session = (name: string, lasts = HOUR) => ({
  access_token: `${name}.${btoa(JSON.stringify({ exp: seconds() + lasts }))}.signature`,
  refresh_token: `renew-${name}`,
  token_type: 'bearer',
  expires_in: lasts,
  expires_at: seconds() + lasts,
  user: { id: '1', email: NINA, aud: 'authenticated' },
})

const save = (saved: ReturnType<typeof session>) =>
  localStorage.setItem(SAVED_AS, JSON.stringify(saved))

const REFUSED: Reply = {
  status: 400,
  body: { code: 400, error_code: 'refresh_token_not_found', msg: 'Not found' },
}
const noConnection = () => {
  throw new TypeError('Failed to fetch')
}

/** Opens the app in a new tab. */
async function open() {
  vi.resetModules()
  const signIn = await import('./signIn')
  const { result } = renderHook(signIn.useSignIn)
  return { ...signIn, status: () => result.current }
}

const settled = (tab: Awaited<ReturnType<typeof open>>) =>
  waitFor(() => expect(tab.status().state).not.toBe('checking'))

beforeEach(() => {
  localStorage.clear()
  // Each test opens its own tabs, which the library warns about.
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  calls = []
  answer = () => ({ body: {} })
  vi.stubGlobal('fetch', async (address: string, options: RequestInit) => {
    const body = options.body ? JSON.parse(options.body as string) : {}
    const call = { address: address.replace('http://sign-in.test/auth/v1', ''), body }
    calls.push(call)
    const { status = 200, body: reply } = answer(call)
    return new Response(status === 204 ? null : JSON.stringify(reply), { status })
  })
})

test('nobody is signed in to start with', async () => {
  const tab = await open()
  await settled(tab)
  expect(tab.status()).toEqual({ state: 'out', ended: false })
  expect(await tab.currentToken()).toBeNull()
  expect(calls).toEqual([])
})

test('signing in lasts when the page is opened again', async () => {
  const pass = session('first')
  answer = () => ({ body: pass })
  const tab = await open()
  await settled(tab)
  expect(await act(() => tab.signIn(` ${NINA} `, 'secret'))).toBeNull()
  expect(calls[0].address).toBe('/token?grant_type=password')
  expect(calls[0].body).toMatchObject({ email: NINA, password: 'secret' })
  expect(tab.status()).toEqual({ state: 'in', email: NINA })

  const later = await open()
  await settled(later)
  expect(later.status()).toEqual({ state: 'in', email: NINA })
  expect(await later.currentToken()).toBe(pass.access_token)
})

test.each([
  ['the wrong details', 400, /don't match an account/],
  ['too many tries', 429, /Can't reach the sign-in service/],
  ['a problem at Supabase', 503, /Can't reach the sign-in service/],
])('%s are explained', async (_, status, message) => {
  answer = () => ({ status, body: { code: status, error_code: 'some_reason', msg: 'No' } })
  const tab = await open()
  await settled(tab)
  expect(await tab.signIn(NINA, 'wrong')).toMatch(message)
  expect(tab.status().state).toBe('out')
})

test('signing in with no connection is explained', async () => {
  answer = noConnection
  const tab = await open()
  await settled(tab)
  expect(await tab.signIn(NINA, 'secret')).toMatch(/Check your internet connection/)
})

test('signing out affects this browser only, and is not taken for an ended sign-in', async () => {
  save(session('first'))
  answer = () => ({ status: 204 })
  const tab = await open()
  await settled(tab)
  await act(() => tab.signOut())
  expect(tab.status()).toEqual({ state: 'out', ended: false })
  expect(calls.map((call) => call.address)).toEqual(['/logout?scope=local'])
  expect(localStorage.getItem(SAVED_AS)).toBeNull()
})

test('signing out works with no connection', async () => {
  save(session('first'))
  answer = noConnection
  const tab = await open()
  await settled(tab)
  await act(() => tab.signOut())
  expect(tab.status()).toEqual({ state: 'out', ended: false })
  expect(localStorage.getItem(SAVED_AS)).toBeNull()
})

test('a refused token is renewed', async () => {
  const [first, second] = [session('first'), session('second')]
  save(first)
  answer = () => ({ body: second })
  const tab = await open()
  await settled(tab)
  expect(await act(() => tab.renewToken(first.access_token))).toBe(second.access_token)
  // A second request that was refused at the same time uses the new one.
  expect(await tab.renewToken(first.access_token)).toBe(second.access_token)
  expect(calls).toHaveLength(1)
  expect(tab.status().state).toBe('in')
})

test('a token that cannot be renewed ends the sign-in, and says so', async () => {
  const first = session('first')
  save(first)
  answer = ({ address }) => (address.startsWith('/token') ? REFUSED : { status: 204 })
  const tab = await open()
  await settled(tab)
  expect(await act(() => tab.renewToken(first.access_token))).toBeNull()
  expect(tab.status()).toEqual({ state: 'out', ended: true })
})

test('a sign-in that ended while the app was closed says so', async () => {
  save(session('first', -60))
  answer = () => REFUSED
  const tab = await open()
  await settled(tab)
  expect(tab.status()).toEqual({ state: 'out', ended: true })
})

test('losing the connection does not sign anyone out', async () => {
  vi.useFakeTimers()
  save(session('first', -60))
  answer = noConnection
  const tab = await open()
  // The library tries again for a while before giving up.
  await act(() => vi.advanceTimersByTimeAsync(60_000))
  expect(tab.status()).toEqual({ state: 'in', email: '' })
  const asked = expect(tab.currentToken()).rejects.toThrow()
  await vi.advanceTimersByTimeAsync(60_000)
  await asked
  expect(localStorage.getItem(SAVED_AS)).not.toBeNull()

  const second = session('second')
  answer = () => ({ body: second })
  await act(() => vi.advanceTimersByTimeAsync(120_000))
  expect(tab.status()).toEqual({ state: 'in', email: NINA })
})

test('signing in again from another tab forgets that this one signed out', async () => {
  const first = session('first')
  save(first)
  answer = ({ address }) => {
    if (address.includes('password')) return { body: session('second') }
    return address.startsWith('/token') ? REFUSED : { status: 204 }
  }
  const [one, two] = [await open(), await open()]
  await settled(one)
  await settled(two)
  await act(() => one.signOut())
  await waitFor(() => expect(two.status()).toEqual({ state: 'out', ended: false }))
  await act(() => two.signIn(NINA, 'secret'))
  await waitFor(() => expect(one.status().state).toBe('in'))

  const token = (await one.currentToken())!
  await act(() => one.renewToken(token))
  expect(one.status()).toEqual({ state: 'out', ended: true })
})
