// Makes sure everything Accountable needs is installed. Every command runs this first,
// before any library exists, so it uses only what comes with Node.js.

import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('..', import.meta.url))

const MINIMUM_NODE = 24

export function stop(message) {
  console.error(`\n${message}\n`)
  process.exit(1)
}

/** Runs a program in the project folder, showing its output. Returns its exit code. */
export function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', ...options })
  return result.status ?? 1
}

function checkNode() {
  const major = Number(process.versions.node.split('.')[0])
  if (major < MINIMUM_NODE) {
    stop(
      `Accountable needs Node.js ${MINIMUM_NODE} or later, and this is ${process.versions.node}.\n` +
        'Install the current version from https://nodejs.org, open a new terminal and try again.',
    )
  }
}

function checkUv() {
  const { error, status } = spawnSync('uv', ['--version'], { stdio: 'ignore' })
  if (error || status !== 0) {
    stop(
      'Accountable needs uv, which runs its server.\n' +
        'Install it from https://docs.astral.sh/uv/getting-started/installation, ' +
        'open a new terminal and try again.',
    )
  }
}

function installScreens() {
  const lock = readFileSync(join(root, 'package-lock.json'))
  const fingerprint = createHash('sha256').update(lock).digest('hex')
  const marker = join(root, 'node_modules', '.accountable-installed')
  if (existsSync(marker) && readFileSync(marker, 'utf8') === fingerprint) return

  console.log(
    "Installing the screens' libraries. This needs the internet and can take a few minutes.",
  )
  const args = ['ci', '--no-audit', '--no-fund']
  // npm tells its scripts where it is. Running that file avoids Windows needing a shell.
  const npm = process.env.npm_execpath
  const code = npm
    ? run(process.execPath, [npm, ...args])
    : run(`npm ${args.join(' ')}`, [], { shell: true })
  if (code !== 0) {
    stop(
      "The screens' libraries could not be installed. The reason is above.\n" +
        'Check the internet connection, close any other copy of Accountable and try again.',
    )
  }
  writeFileSync(marker, fingerprint)
}

function installServer() {
  // Quick, and works offline, when nothing has changed.
  if (run('uv', ['sync', '--locked', '--quiet']) !== 0) {
    stop(
      "The server's libraries could not be installed. The reason is above.\n" +
        'Check the internet connection and try again.',
    )
  }
}

export function setup() {
  checkNode()
  checkUv()
  installScreens()
  installServer()
}
