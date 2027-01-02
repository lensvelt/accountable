import { beforeEach, expect, test, vi } from 'vitest'
import { currentToken, endSignIn, renewToken } from '../lib/signIn'
import { request } from './client'

const SIGNED_OUT = 'You have been signed out. Sign in again to carry on.'
const NO_ANSWER = "Can't reach Accountable. Check your internet connection, then try again."

let sent: { authorization: string; body: unknown }[]

/** Stands in for the server: one status for each request, in turn. */
function server(...statuses: number[]) {
  sent = []
  vi.stubGlobal('fetch', async (_: string, { headers, body }: RequestInit) => {
    sent.push({ authorization: new Headers(headers).get('authorization')!, body })
    const status = statuses[sent.length - 1]
    return new Response(JSON.stringify({ message: 'From the server' }), { status })
  })
}

const tokensSent = () => sent.map(({ authorization }) => authorization)

beforeEach(() => {
  vi.mocked(currentToken).mockReset().mockResolvedValue('first')
  vi.mocked(renewToken).mockReset().mockResolvedValue('second')
  vi.mocked(endSignIn).mockClear()
})

test('the token goes with every request', async () => {
  server(200, 200)
  await request('GET', '/deals')
  await request('POST', '/deals', { name: 'Refit' })
  expect(tokensSent()).toEqual(['Bearer first', 'Bearer first'])
})

test('a refused token is renewed once, and the request sent again', async () => {
  server(401, 200)
  await request('POST', '/deals', { name: 'Refit' })
  expect(renewToken).toHaveBeenCalledWith('first')
  expect(tokensSent()).toEqual(['Bearer first', 'Bearer second'])
  expect(sent[1].body).toBe(sent[0].body)
  expect(endSignIn).not.toHaveBeenCalled()
})

test('if the new token is refused too, the sign-in ends', async () => {
  server(401, 401)
  await expect(request('GET', '/deals')).rejects.toMatchObject({ status: 401, message: SIGNED_OUT })
  expect(sent).toHaveLength(2)
  expect(endSignIn).toHaveBeenCalledOnce()
})

test('if it cannot be renewed, nothing more is sent', async () => {
  vi.mocked(renewToken).mockResolvedValue(null)
  server(401)
  await expect(request('GET', '/deals')).rejects.toMatchObject({ status: 401, message: SIGNED_OUT })
  expect(sent).toHaveLength(1)
})

test('with nobody signed in, nothing is sent', async () => {
  vi.mocked(currentToken).mockResolvedValue(null)
  server()
  await expect(request('GET', '/deals')).rejects.toMatchObject({ status: 401 })
  expect(sent).toEqual([])
})

test.each([
  ['the server', () => vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed')))],
  ['the sign-in service', () => vi.mocked(currentToken).mockRejectedValue(new Error('Offline'))],
])('losing the connection to %s signs nobody out', async (_, lose) => {
  server()
  lose()
  await expect(request('GET', '/deals')).rejects.toMatchObject({ status: 0, message: NO_ANSWER })
  expect(endSignIn).not.toHaveBeenCalled()
})

test('a server that cannot check the sign-in just now signs nobody out', async () => {
  server(503)
  await expect(request('GET', '/deals')).rejects.toMatchObject({ message: 'From the server' })
  expect(renewToken).not.toHaveBeenCalled()
  expect(endSignIn).not.toHaveBeenCalled()
})
