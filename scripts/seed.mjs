// npm run seed: replaces everything in the local copy with fresh sample data. Never touches Supabase.

import { localSettings } from './local.mjs'
import { run, setup } from './setup.mjs'

setup()
process.exit(
  run('uv', ['run', '--no-sync', 'python', '-m', 'backend.seed'], { env: localSettings }),
)
