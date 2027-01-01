// npm run format: tidies the layout of all the code.

import { PRETTIER, SCREEN_CODE } from './code.mjs'
import { run, setup } from './setup.mjs'

setup()
const codes = [
  run(process.execPath, [PRETTIER, '--write', '--log-level=warn', ...SCREEN_CODE]),
  run('uv', ['run', '--no-sync', 'ruff', 'format', 'backend']),
]
process.exit(codes.every((code) => code === 0) ? 0 : 1)
