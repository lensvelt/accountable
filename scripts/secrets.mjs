// Looks for passwords and keys with gitleaks, in everything ever committed and in the files as
// they are now. Files that git ignores, such as .env, are left out, because they never leave this
// computer. An .env that git doesn't ignore is checked like any other file.
// With --staged, looks only in what is about to be committed.

import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { root, run, stop } from './setup.mjs'

const VERSION = '8.30.1'

// What each download must be, from the gitleaks release page.
const DOWNLOADS = {
  'win32-x64': [
    'windows_x64.zip',
    'd29144deff3a68aa93ced33dddf84b7fdc26070add4aa0f4513094c8332afc4e',
  ],
  'win32-arm64': [
    'windows_arm64.zip',
    'b95f5e4f5c425cedca7ee203d9afd29597e692c4924a12ed42f970537c72cc0f',
  ],
  'darwin-x64': [
    'darwin_x64.tar.gz',
    'dfe101a4db2255fc85120ac7f3d25e4342c3c20cf749f2c20a18081af1952709',
  ],
  'darwin-arm64': [
    'darwin_arm64.tar.gz',
    'b40ab0ae55c505963e365f271a8d3846efbc170aa17f2607f13df610a9aeb6a5',
  ],
  'linux-x64': [
    'linux_x64.tar.gz',
    '551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb',
  ],
  'linux-arm64': [
    'linux_arm64.tar.gz',
    'e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080',
  ],
}

const windows = process.platform === 'win32'

async function download(file, expected) {
  const address = `https://github.com/gitleaks/gitleaks/releases/download/v${VERSION}/gitleaks_${VERSION}_${file}`
  const response = await fetch(address).catch((error) => ({ ok: false, status: error.message }))
  if (!response.ok) {
    stop(`gitleaks could not be downloaded (${response.status}). Check the internet connection.`)
  }
  const contents = Buffer.from(await response.arrayBuffer())
  if (createHash('sha256').update(contents).digest('hex') !== expected) {
    stop('The gitleaks download is not the file it should be, so it has not been used.')
  }
  return contents
}

/** Returns where gitleaks is, downloading it the first time. */
async function findGitleaks() {
  const folder = join(root, '.cache', `gitleaks-${VERSION}`)
  const program = join(folder, windows ? 'gitleaks.exe' : 'gitleaks')
  if (existsSync(program)) return program

  const platform = `${process.platform}-${process.arch}`
  if (!DOWNLOADS[platform]) stop(`gitleaks has no download for this computer (${platform}).`)
  const [file, expected] = DOWNLOADS[platform]
  const contents = await download(file, expected)
  mkdirSync(folder, { recursive: true })
  const archive = join(folder, file)
  writeFileSync(archive, contents)
  // Windows' own tar opens zip files. Another tar, such as Git's, may not.
  const tar = windows ? join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar'
  const code = run(tar, ['-xf', archive, '-C', folder])
  rmSync(archive)
  if (code !== 0) stop('gitleaks could not be unpacked. The reason is above.')
  return program
}

/** Copies every file git doesn't ignore, so that only those are searched. */
function copyFiles(folder) {
  const args = ['ls-files', '-z', '--cached', '--others', '--exclude-standard']
  const { status, stdout } = spawnSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: Infinity,
  })
  if (status !== 0) stop('git could not list the files to check for secrets.')
  for (const file of new Set(stdout.split('\0').filter(Boolean))) {
    if (existsSync(join(root, file)))
      cpSync(join(root, file), join(folder, file), { recursive: true })
  }
}

const gitleaks = await findGitleaks()
const options = ['--no-banner', '--redact', '--verbose']

function checkStaged() {
  return run(gitleaks, ['git', '--staged', ...options, '.']) === 0
}

function checkHistory() {
  console.log('Everything ever committed:')
  return run(gitleaks, ['git', ...options, '.']) === 0
}

function checkFiles() {
  console.log('\nThe files as they are now:')
  const copy = mkdtempSync(join(tmpdir(), 'accountable-secrets-'))
  try {
    copyFiles(copy)
    return run(gitleaks, ['dir', ...options, '.'], { cwd: copy }) === 0
  } finally {
    rmSync(copy, { recursive: true, force: true })
  }
}

const checks = process.argv.includes('--staged') ? [checkStaged] : [checkHistory, checkFiles]
// Every check runs, even if an earlier one finds something.
const results = checks.map((runCheck) => runCheck())
process.exitCode = results.every(Boolean) ? 0 : 1
