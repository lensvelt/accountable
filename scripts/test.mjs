// npm test: runs every kind of test, even if an earlier one fails.

import { spawn } from 'node:child_process'
import { setup } from './setup.mjs'

setup()

const node = process.execPath
const frontend = new URL('../frontend/', import.meta.url)

/** Runs one check, and keeps what it says together until it has finished. */
function check(name, command, args, options = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { ...options, stdio: ['ignore', 'pipe', 'pipe'] })
    let output = ''
    child.stdout.on('data', (text) => (output += text))
    child.stderr.on('data', (text) => (output += text))
    child.once('error', (error) => (output += error.message))
    child.once('close', (code) => {
      console.log(`\n=== ${name} ===\n\n${output.trim()}`)
      resolve({ name, passed: code === 0 })
    })
  })
}

// The browser tests are shared between copies of the app, each with its own ports and database.
const COPIES = 3
const browserTests = Array.from({ length: COPIES }, (_, index) => {
  const share = `${index + 1}/${COPIES}`
  return () =>
    check(`Browser tests ${share}`, node, ['node_modules/@playwright/test/cli.js', 'test', `--shard=${share}`], {
      env: { ...process.env, ACCOUNTABLE_TEST_COPY: String(index) },
    })
})

const results = []
const together = async (...checks) => results.push(...(await Promise.all(checks.map((run) => run()))))

console.log('Running every test. This takes about four minutes.')
// On their own, because some of them measure speed.
await together(() => check('Server tests', 'uv', ['run', '--no-sync', 'pytest']))
await together(
  () => check('Screen types', node, ['../node_modules/typescript/bin/tsc', '--noEmit'], { cwd: frontend }),
  () => check('Screen tests', node, ['../node_modules/vitest/vitest.mjs', 'run'], { cwd: frontend }),
)
await together(...browserTests)

console.log('\n=== Results ===\n')
for (const { name, passed } of results) console.log(`${passed ? 'Passed' : 'FAILED'}  ${name}`)
process.exit(results.every(({ passed }) => passed) ? 0 : 1)
