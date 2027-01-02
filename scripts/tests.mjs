// Every kind of test, in groups that can run together.

import { join } from 'node:path'
import { check } from './runner.mjs'
import { root } from './setup.mjs'

const node = process.execPath
const frontend = new URL('../frontend/', import.meta.url)

export const unitTests = [
  // On their own, because some of them measure speed.
  [() => check('Server tests', 'uv', ['run', '--no-sync', 'pytest', '--cov'])],
  [
    () =>
      check('Screen types', node, ['node_modules/typescript/bin/tsc', '--noEmit'], {
        cwd: frontend,
      }),
    () =>
      check('Screen tests', node, ['../node_modules/vitest/vitest.mjs', 'run', '--coverage'], {
        cwd: frontend,
      }),
  ],
]

// The browser tests are shared between copies of the app, each with its own ports and database.
const COPIES = 3
export const browserTests = Array.from({ length: COPIES }, (_, index) => {
  const share = `${index + 1}/${COPIES}`
  const args = ['node_modules/@playwright/test/cli.js', 'test', `--shard=${share}`]
  const env = {
    ...process.env,
    ACCOUNTABLE_TEST_COPY: String(index),
    // Playwright's copies would otherwise share one cache. Windows refuses when two write a file.
    PWTEST_CACHE_DIR: join(root, '.cache', `playwright-${index}`),
  }
  return () => check(`Browser tests ${share}`, node, args, { env })
})
