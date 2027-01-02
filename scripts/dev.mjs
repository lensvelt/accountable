// npm run dev: starts the local copy. That is the server, the screens, and the stand-in for
// Supabase Auth.

import { runApp } from './app.mjs'
import { API_PORT, localSettings, people, SIGN_IN_PORT, WEB_PORT } from './local.mjs'
import { checkPorts } from './ports.mjs'
import { setup } from './setup.mjs'

const PORTS = [API_PORT, WEB_PORT, SIGN_IN_PORT]

setup()
await checkPorts(PORTS)
console.log('Starting Accountable...')
await runApp({
  programs: [
    { name: 'server', command: 'uv run --no-sync python -m backend.app', env: localSettings },
    {
      name: 'screens',
      command: 'node node_modules/vite/bin/vite.js frontend',
      env: localSettings,
    },
    { name: 'sign-in', command: 'node stand-in/server.mjs', env: localSettings },
  ],
  ports: PORTS,
  readyMessage:
    `Accountable is ready: http://localhost:${WEB_PORT}\n` +
    'This is the local copy, with sample data. Sign in as any of these made-up people:\n' +
    `  ${people.emails.join('\n  ')}\n` +
    `Password: ${people.password}`,
})
