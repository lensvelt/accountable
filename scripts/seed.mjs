// npm run seed: replaces everything in the database with fresh sample data.

import { run, setup } from './setup.mjs'

setup()
process.exit(run('uv', ['run', '--no-sync', 'python', '-m', 'backend.seed']))
