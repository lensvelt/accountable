// npm start: runs the shared app as Render does, on the team's data in Supabase.

import { runApp } from './app.mjs'
import { checkPorts } from './ports.mjs'
import { run, setup, stop } from './setup.mjs'
import { API_PORT, sharedSettings } from './shared.mjs'

setup()
const settings = sharedSettings()
await checkPorts([API_PORT])

console.log("Starting the shared app. This is the team's shared data, not a local copy.")
console.log('Building the screens...')
const build = ['node_modules/vite/bin/vite.js', 'build', 'frontend']
if (run(process.execPath, build, { env: settings }) !== 0) {
  stop('The screens could not be built. The reason is above.')
}
await runApp({
  programs: [
    {
      name: 'server',
      command: 'uv run --no-sync python -m backend.app --with-screens',
      env: { ...settings, ACCOUNTABLE_API_PORT: String(API_PORT) },
    },
  ],
  ports: [API_PORT],
  readyMessage:
    `Accountable is ready: http://localhost:${API_PORT}\n` +
    "This is the team's shared data. Everyone sees the changes you make.",
})
