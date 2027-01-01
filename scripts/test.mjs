// npm test: runs every kind of test, even if an earlier one fails.

import { runChecks } from './runner.mjs'
import { setup } from './setup.mjs'
import { browserTests, unitTests } from './tests.mjs'

setup()
console.log('Running every test. This takes about four minutes.')
process.exit(await runChecks([...unitTests, browserTests]))
