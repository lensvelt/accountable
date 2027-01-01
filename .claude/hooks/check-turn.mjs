// Runs when Claude Code finishes a turn. If files have changed since the last time, runs
// npm run check:quick, and sends any failures back to fix.

import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const BLOCK = 2
const LONGEST_REPORT = 4000

const root = fileURLToPath(new URL('../..', import.meta.url))
const lastChecked = join(root, '.cache', 'last-turn-checked')

/** Sums up every file git doesn't ignore, so that any change to one gives a different answer. */
function fingerprintFiles() {
  const args = ['ls-files', '-z', '--cached', '--others', '--exclude-standard']
  const { stdout } = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: Infinity })
  const hash = createHash('sha256')
  for (const file of [...new Set(stdout.split('\0'))].sort()) {
    const path = join(root, file)
    if (!statSync(path, { throwIfNoEntry: false })?.isFile()) continue
    const contents = readFileSync(path)
    hash.update(`${file}\0${contents.length}\0`).update(contents)
  }
  return hash.digest('hex')
}

function alreadyChecked(fingerprint) {
  return existsSync(lastChecked) && readFileSync(lastChecked, 'utf8') === fingerprint
}

function recordChecked(fingerprint) {
  mkdirSync(dirname(lastChecked), { recursive: true })
  writeFileSync(lastChecked, fingerprint)
}

/** Keeps only the checks that failed, or everything if the checks never got as far as running. */
function describeFailures(output) {
  const failed = [...output.matchAll(/^FAILED {2}(.+)$/gm)].map(([, name]) => name.trim())
  const reports = output
    .split(/^(?==== .+ ===\r?$)/m)
    .filter((report) => failed.some((name) => report.startsWith(`=== ${name} ===`)))
  return (reports.length ? reports : [output])
    .map((report) => report.trim().slice(-LONGEST_REPORT))
    .join('\n\n')
}

function checkTurn() {
  const fingerprint = fingerprintFiles()
  if (alreadyChecked(fingerprint)) return

  const { status, stdout, stderr } = spawnSync('npm run check:quick', {
    cwd: root,
    shell: true,
    encoding: 'utf8',
    maxBuffer: Infinity,
  })
  // Recorded even after a failure, so that a later turn that changes nothing isn't held up by it.
  recordChecked(fingerprint)
  if (status === 0) return

  console.error(
    'npm run check:quick failed. Fix the cause, then run it again yourself, because this hook ' +
      'will not check a second time. If you cannot fix it, tell the user what still fails.\n\n' +
      describeFailures(`${stdout}\n${stderr}`),
  )
  process.exitCode = BLOCK
}

// True when this hook has already sent Claude back once. Stopping now prevents an endless loop.
const { stop_hook_active: alreadyBlocked } = JSON.parse(readFileSync(0, 'utf8'))
if (!alreadyBlocked) checkTurn()
