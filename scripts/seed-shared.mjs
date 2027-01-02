// npm run seed:shared: replaces everything in the team's shared data with fresh sample data, once
// someone has typed a word to confirm it.

import { run, setup } from './setup.mjs'
import { sharedSettings } from './shared.mjs'

setup()
const env = sharedSettings()
process.exit(run('uv', ['run', '--no-sync', 'python', '-m', 'backend.seed', '--shared'], { env }))
