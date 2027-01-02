import { execFileSync, spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { testEnv } from '../playwright.config'
import { count, expect, NOBODY, signIn, test } from './fixtures'

// This file starts and stops a copy of its own, in the same way as `npm run dev`.

const folder = mkdtempSync(join(tmpdir(), 'accountable-restart-'))
const webPort = Number(testEnv.ACCOUNTABLE_WEB_PORT) + 5
const env = {
  ...process.env,
  ACCOUNTABLE_API_PORT: String(Number(testEnv.ACCOUNTABLE_API_PORT) + 5),
  ACCOUNTABLE_WEB_PORT: String(webPort),
  ACCOUNTABLE_SIGN_IN_PORT: String(Number(testEnv.ACCOUNTABLE_SIGN_IN_PORT) + 5),
  ACCOUNTABLE_DATA_FOLDER: folder,
  // The team's settings, which the local copy has to ignore. Nothing answers at these addresses.
  DATABASE_URL: 'postgresql://team:secret@127.0.0.1:1/postgres',
  SUPABASE_URL: 'http://127.0.0.1:1',
  SUPABASE_PUBLISHABLE_KEY: 'team',
}
const PORTS = [env.ACCOUNTABLE_API_PORT, env.ACCOUNTABLE_WEB_PORT, env.ACCOUNTABLE_SIGN_IN_PORT]
const home = `http://localhost:${webPort}`

let app: ChildProcess | null = null

async function start() {
  app = spawn('node', ['scripts/dev.mjs'], { env, detached: process.platform !== 'win32' })
  let output = ''
  const ready = new Promise<void>((resolve, reject) => {
    app!.stdout!.on('data', (text) => {
      output += text
      if (output.includes('Accountable is ready')) resolve()
    })
    app!.once('exit', () => reject(new Error(`The app stopped early:\n${output}`)))
  })
  await ready
}

/** Stops it abruptly, as closing the terminal would. Saved changes must survive even that. */
async function stop() {
  if (!app || app.exitCode !== null) return
  const exited = once(app, 'exit')
  // Once one part goes, the app stops the rest itself. taskkill then reports that it couldn't, so
  // what it says is ignored, and the ports show whether everything really stopped.
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(app.pid), '/t', '/f'])
  else process.kill(-app.pid!, 'SIGKILL')
  await exited
  app = null
  await expect.poll(async () => (await Promise.all(PORTS.map(answers))).some(Boolean)).toBe(false)
}

const answers = (port: string) =>
  fetch(`http://127.0.0.1:${port}`).then(
    () => true,
    () => false,
  )

/** Fingerprints of the real databases. One that doesn't exist yet has none. */
const realDatabases = () =>
  ['data/local.db', 'data/accountable.db'].map((file) =>
    existsSync(file) ? createHash('sha256').update(readFileSync(file)).digest('hex') : null,
  )

test.use({ storageState: NOBODY })

test.afterAll(async () => {
  await stop()
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
})

test('changes survive a restart, and a reset brings the sample data back', async ({ page }) => {
  test.setTimeout(120_000)
  const realBefore = realDatabases()

  await start()
  await page.goto(`${home}/organizations`)
  await signIn(page)
  await expect(count(page)).toHaveText('24 organizations')
  await page.getByRole('button', { name: 'Add organization' }).click()
  await page.getByRole('dialog').getByLabel('Name').fill('Zephyr Tools')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.getByRole('button', { name: 'Delete Ashgrove Manufacturing' }).click()
  await page.getByRole('button', { name: 'Delete organization' }).click()
  await expect(page.getByRole('link', { name: 'Ashgrove Manufacturing' })).toHaveCount(0)
  await page.goto('about:blank')
  await stop()

  await start()
  // Still signed in, as well.
  await page.goto(`${home}/organizations`)
  await expect(count(page)).toHaveText('24 organizations')
  await expect(page.getByRole('link', { name: 'Zephyr Tools' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ashgrove Manufacturing' })).toHaveCount(0)

  const said = execFileSync('node', ['scripts/seed.mjs'], { env, encoding: 'utf8' })
  expect(said).toMatch(/sample data/i)
  await page.reload()
  await expect(page.getByRole('link', { name: 'Ashgrove Manufacturing' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Zephyr Tools' })).toHaveCount(0)
  await page.goto('about:blank')
  await stop()

  expect(realDatabases()).toEqual(realBefore)
})
