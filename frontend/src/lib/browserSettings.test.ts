import { expect, test } from 'vitest'
import { browserSettings } from './browserSettings'

const URL = 'https://abcd.supabase.co'
const settings = (key: string) =>
  browserSettings({
    SUPABASE_URL: URL,
    SUPABASE_PUBLISHABLE_KEY: key,
    DATABASE_URL: 'postgresql://team:secret@db/postgres',
  })
const oldKey = (role: string) => `header.${btoa(JSON.stringify({ role }))}.signature`

test.each(['sb_publishable_abc', oldKey('anon')])('only the two public settings', (key) => {
  expect(settings(key)).toEqual({
    'import.meta.env.SUPABASE_URL': JSON.stringify(URL),
    'import.meta.env.SUPABASE_PUBLISHABLE_KEY': JSON.stringify(key),
  })
})

test.each(['sb_secret_abc', oldKey('service_role')])('a secret key is refused', (key) => {
  expect(() => settings(key)).toThrow('holds a secret key')
})

test('a missing one is named', () => {
  expect(() => browserSettings({ SUPABASE_URL: URL })).toThrow('SUPABASE_PUBLISHABLE_KEY')
})
