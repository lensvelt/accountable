// Takes the place of Supabase Auth in the local copy and the tests, for the few requests the app
// makes. It has its own keys and made-up people, and uses only what comes with Node.js.

import {
  createHash,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  randomUUID,
  sign,
  verify,
} from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'

const PORT = Number(process.env.ACCOUNTABLE_SIGN_IN_PORT)
const FOLDER = process.env.ACCOUNTABLE_DATA_FOLDER
const PASS_LASTS_SECONDS = 3600
const LARGEST_REQUEST = 10_000

const people = JSON.parse(readFileSync(new URL('people.json', import.meta.url), 'utf8'))
const issuer = `http://127.0.0.1:${PORT}/auth/v1`

/** Kept with the local copy's data, so people stay signed in when the app restarts. */
function loadPrivateKey() {
  const file = join(FOLDER, 'sign-in-key.json')
  if (!existsSync(file)) {
    const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
    mkdirSync(FOLDER, { recursive: true })
    // Written under another name first, so that an interrupted start can't leave half a key.
    writeFileSync(`${file}.unfinished`, JSON.stringify(privateKey.export({ format: 'jwk' })))
    renameSync(`${file}.unfinished`, file)
  }
  return createPrivateKey({ key: JSON.parse(readFileSync(file, 'utf8')), format: 'jwk' })
}

const privateKey = loadPrivateKey()
const publicKey = createPublicKey(privateKey)
const publicJwk = publicKey.export({ format: 'jwk' })
const keyId = createHash('sha256').update(publicJwk.x).digest('hex').slice(0, 16)

const encode = (data) => Buffer.from(JSON.stringify(data)).toString('base64url')
const now = () => Math.floor(Date.now() / 1000)
const withKey = (key) => ({ key, dsaEncoding: 'ieee-p1363' })

function makeToken(claims) {
  const text = `${encode({ alg: 'ES256', typ: 'JWT', kid: keyId })}.${encode(claims)}`
  return `${text}.${sign('sha256', Buffer.from(text), withKey(privateKey)).toString('base64url')}`
}

/** What a token says, or null if this program didn't make it. */
function readToken(token) {
  const [header, claims, signature] = String(token).split('.')
  const text = Buffer.from(`${header}.${claims}`)
  const given = Buffer.from(signature ?? '', 'base64url')
  if (!verify('sha256', text, withKey(publicKey), given)) return null
  return JSON.parse(Buffer.from(claims, 'base64url').toString())
}

/** The same person always has the same ID, in the form Supabase uses. */
function personId(email) {
  const hash = createHash('sha256').update(email).digest('hex')
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`
}

function makeSession(email) {
  const expires = now() + PASS_LASTS_SECONDS
  const person = { aud: 'authenticated', role: 'authenticated', email, is_anonymous: false }
  const claims = { ...person, iss: issuer, sub: personId(email), iat: now(), exp: expires }
  return {
    access_token: makeToken({ ...claims, session_id: randomUUID() }),
    token_type: 'bearer',
    expires_in: PASS_LASTS_SECONDS,
    expires_at: expires,
    refresh_token: makeToken({ renews: email, id: randomUUID() }),
    user: { ...person, id: personId(email), app_metadata: {}, user_metadata: {}, identities: [] },
  }
}

const refusal = (error_code, msg) => [400, { code: 400, error_code, msg }]

function signIn({ email, password }) {
  const known = people.emails.find((each) => each === String(email).trim().toLowerCase())
  return known && password === people.password
    ? [200, makeSession(known)]
    : refusal('invalid_credentials', 'Invalid login credentials')
}

function renew({ refresh_token }) {
  const email = readToken(refresh_token)?.renews
  return people.emails.includes(email)
    ? [200, makeSession(email)]
    : refusal('refresh_token_not_found', 'Invalid Refresh Token: Refresh Token Not Found')
}

const ANSWERS = {
  'POST /auth/v1/token?grant_type=password': signIn,
  'POST /auth/v1/token?grant_type=refresh_token': renew,
  'POST /auth/v1/logout?scope=local': () => [204],
  'GET /auth/v1/.well-known/jwks.json': () => [
    200,
    { keys: [{ ...publicJwk, kid: keyId, alg: 'ES256', use: 'sig' }] },
  ],
}

async function readBody(request) {
  let text = ''
  for await (const part of request) {
    text += part
    if (text.length > LARGEST_REQUEST) throw new Error('Too large')
  }
  return text ? JSON.parse(text) : {}
}

async function answer(request) {
  if (request.method === 'OPTIONS') return [204]
  const respond = ANSWERS[`${request.method} ${request.url}`]
  if (!respond) return [404, { code: 404, msg: 'Not found' }]
  try {
    return respond((await readBody(request)) ?? {})
  } catch {
    return refusal('bad_json', 'Could not read the request')
  }
}

createServer(async (request, response) => {
  const [status, body] = await answer(request)
  // The screens are at another address, so the browser asks whether they may call. Supabase
  // lets any website ask, and so does this.
  response.writeHead(status, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': request.headers['access-control-request-headers'] ?? '*',
    'Content-Type': 'application/json',
  })
  response.end(body && JSON.stringify(body))
}).listen(PORT, '127.0.0.1')
