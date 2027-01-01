// npm run check: checks the code's layout, quality, types and secrets, then runs every test.
// npm run check:quick: the same without the browser tests.

import { PRETTIER, SCREEN_CODE } from './code.mjs'
import { check, runChecks } from './runner.mjs'
import { setup } from './setup.mjs'
import { browserTests, unitTests } from './tests.mjs'

const quick = process.argv.includes('--quick')
const node = process.execPath
const python = (name, ...args) => check(name, 'uv', ['run', '--no-sync', ...args])

const codeChecks = [
  () => check('Screen layout (Prettier)', node, [PRETTIER, '--check', ...SCREEN_CODE]),
  () =>
    check('Screen code (ESLint)', node, [
      'node_modules/eslint/bin/eslint.js',
      ...SCREEN_CODE.filter((path) => path !== 'package.json'),
    ]),
  () => python('Server layout (ruff format)', 'ruff', 'format', '--check', 'backend'),
  () => python('Server code (ruff check)', 'ruff', 'check', 'backend'),
  () => python('Server types (ty)', 'ty', 'check', '--error-on-warning', 'backend'),
  () => check('Secrets (gitleaks)', node, ['scripts/secrets.mjs']),
]

setup()
console.log(
  quick
    ? 'Running every check except the browser tests.'
    : 'Running every check. This takes about five minutes.',
)
process.exit(await runChecks([codeChecks, ...unitTests, ...(quick ? [] : [browserTests])]))
