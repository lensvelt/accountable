import { rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from '@playwright/test'

// The tests run their own copy of the app, with its own ports and database,
// so they never touch the real one and it can stay open.
// Setting a copy number lets several runs go side by side, such as one for each test file.
const copy = Number(process.env.ACCOUNTABLE_TEST_COPY ?? 0)
const API_PORT = String(8001 + copy * 10)
const WEB_PORT = String(5174 + copy * 10)
const folder = join(tmpdir(), `accountable-e2e-${copy}`)
const database = join(folder, 'accountable.db').replaceAll('\\', '/')

// Every run starts with a new database. The tests' own processes read this file too, but by then
// the app is using it.
if (process.env.TEST_WORKER_INDEX === undefined) rmSync(folder, { recursive: true, force: true })

/** What makes a copy of the app, or its reset command, use the tests' own ports and database. */
export const testEnv = {
  ACCOUNTABLE_API_PORT: API_PORT,
  ACCOUNTABLE_WEB_PORT: WEB_PORT,
  ACCOUNTABLE_DATABASE_URL: `sqlite:///${database}`,
}

export default defineConfig({
  testDir: 'e2e',
  outputDir: `test-results/${copy}`,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  // GitHub keeps the report when a run fails. Each copy of the app writes its own.
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never', outputFolder: `playwright-report/${copy}` }]]
    : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      name: 'server',
      command: 'uv run --no-sync python -m backend.app',
      port: Number(API_PORT),
      env: testEnv,
    },
    {
      name: 'screens',
      command: 'node node_modules/vite/bin/vite.js frontend',
      port: Number(WEB_PORT),
      env: testEnv,
    },
  ],
})
