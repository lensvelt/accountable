// The local copy's settings. They replace any the terminal already has, and its database is always
// a SQLite file on this computer, so it can't be pointed at the team's data.

import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { root } from './setup.mjs'

export const API_PORT = Number(process.env.ACCOUNTABLE_API_PORT ?? 8000)
export const WEB_PORT = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173)
export const SIGN_IN_PORT = Number(process.env.ACCOUNTABLE_SIGN_IN_PORT ?? 8003)

const folder = resolve(root, process.env.ACCOUNTABLE_DATA_FOLDER ?? 'data')

export const localSettings = {
  ...process.env,
  RENDER: '',
  ACCOUNTABLE_API_PORT: String(API_PORT),
  ACCOUNTABLE_WEB_PORT: String(WEB_PORT),
  ACCOUNTABLE_SIGN_IN_PORT: String(SIGN_IN_PORT),
  ACCOUNTABLE_DATA_FOLDER: folder,
  DATABASE_URL: `sqlite:///${join(folder, 'local.db').replaceAll('\\', '/')}`,
  // Not "localhost", which Windows is slow to look up.
  SUPABASE_URL: `http://127.0.0.1:${SIGN_IN_PORT}`,
  SUPABASE_PUBLISHABLE_KEY: 'local-copy',
}

/** The made-up people who can sign in to the local copy. */
export const people = JSON.parse(readFileSync(join(root, 'stand-in', 'people.json'), 'utf8'))
