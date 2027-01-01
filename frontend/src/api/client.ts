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

const NO_ANSWER =
  "Accountable's server isn't answering. Check that it is still running, then try again."

/** Every request to the server goes through here, so a sign-in could be added in one place. */
export async function request<Result>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  address: string,
  body?: unknown,
): Promise<Result> {
  let reply: Response
  try {
    reply = await fetch(`/api${address}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(NO_ANSWER, 0)
  }
  if (reply.status === 204) return undefined as Result
  const data = await reply.json().catch(() => null)
  if (reply.ok && data !== null) return data as Result
  throw new ApiError(data?.message ?? NO_ANSWER, reply.status, data?.errors)
}
