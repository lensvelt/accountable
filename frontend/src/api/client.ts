import { currentToken, endSignIn, renewToken } from '../lib/signIn'

/** A refused or failed request, in words that can be shown to the salesperson. */
export class ApiError extends Error {
  readonly status: number
  /** A message for each field that needs correcting. */
  readonly fields: Record<string, string>

  constructor(message: string, status: number, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

const NO_ANSWER = "Can't reach Accountable. Check your internet connection, then try again."
const SIGNED_OUT = 'You have been signed out. Sign in again to carry on.'
const REFUSED = 401

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'

/** Every request to the server goes through here, and carries the person's token. */
export async function request<Result>(
  method: Method,
  address: string,
  body?: unknown,
): Promise<Result> {
  const send = (token: string) =>
    fetch(`/api${address}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })

  const reply = await sendSignedIn(send)
  if (reply.status === 204) return undefined as Result
  const data = await reply.json().catch(() => null)
  if (reply.ok && data !== null) return data as Result
  throw new ApiError(data?.message ?? NO_ANSWER, reply.status, data?.errors)
}

/** Sends a request. If the token is refused, renews it and tries once more. */
async function sendSignedIn(send: (token: string) => Promise<Response>): Promise<Response> {
  try {
    const token = await currentToken()
    if (token !== null) {
      const reply = await send(token)
      if (reply.status !== REFUSED) return reply
      const renewed = await renewToken(token)
      if (renewed !== null) {
        const second = await send(renewed)
        if (second.status !== REFUSED) return second
        await endSignIn()
      }
    }
  } catch {
    // Losing the connection isn't the same as being signed out.
    throw new ApiError(NO_ANSWER, 0)
  }
  throw new ApiError(SIGNED_OUT, REFUSED)
}
