// The shared app's settings, from .env. One the terminal already has wins over the file.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseEnv } from 'node:util'
import { root, stop } from './setup.mjs'

const NEEDED = ['DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']

export const API_PORT = Number(process.env.ACCOUNTABLE_API_PORT ?? 8000)

export function sharedSettings() {
  const file = join(root, '.env')
  const saved = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {}
  const settings = Object.fromEntries(
    NEEDED.map((name) => [name, (process.env[name] ?? saved[name] ?? '').trim()]),
  )
  const missing = NEEDED.filter((name) => !settings[name])
  if (missing.length > 0) {
    stop(
      `The shared app can't start without ${missing.join(' and ')}.\n` +
        'Add it to the file called .env in this folder, as NAME=value on a line of its own. ' +
        'docs/STATUS.md says where to find each one in Supabase.\n' +
        'To try Accountable without Supabase, run npm run dev instead.',
    )
  }
  return { ...process.env, ...settings }
}
