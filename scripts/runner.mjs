// Runs checks and reports on them. Used by npm test and npm run check.

import { spawn } from 'node:child_process'
import { root } from './setup.mjs'

/** Runs one check, and keeps what it says together until it has finished. */
export function check(name, command, args, options = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd: root, ...options, stdio: ['ignore', 'pipe', 'pipe'] })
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

/**
 * Runs groups of checks one group after another, and the checks within a group together.
 * Carries on when one fails, then lists them all. Returns the exit code.
 */
export async function runChecks(groups) {
  const results = []
  for (const group of groups) results.push(...(await Promise.all(group.map((start) => start()))))

  console.log('\n=== Results ===\n')
  for (const { name, passed } of results) console.log(`${passed ? 'Passed' : 'FAILED'}  ${name}`)
  return results.every(({ passed }) => passed) ? 0 : 1
}
