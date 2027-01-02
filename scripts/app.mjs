// Runs one or more programs until they stop or Ctrl+C is pressed. Used by npm run dev and npm start.

import { untilReady } from './ports.mjs'
import { stop } from './setup.mjs'

/** `programs` is what concurrently takes, and `ports` where they answer once they are ready. */
export async function runApp({ programs, ports, readyMessage }) {
  // Loaded here, not at the top, because the setup may have only just installed it.
  const { concurrently } = await import('concurrently')

  let stopping = false
  let stopped = false
  process.on('SIGINT', () => {
    stopping = true
  })

  const { commands, result } = concurrently(programs, {
    killOthersOn: ['success', 'failure'],
    prefixColors: ['cyan', 'green', 'magenta'],
  })
  const finished = result
    .then(
      () => {},
      () => {},
    )
    .then(() => {
      stopped = true
    })

  if (await untilReady(ports, () => stopped || stopping)) {
    console.log(`\n${readyMessage}\nPress Ctrl+C to stop it.\n`)
  } else if (!stopped && !stopping) {
    console.error('\nAccountable took too long to start, so it has been stopped.\n')
    commands.forEach((command) => command.kill())
  }

  await finished
  if (stopping) {
    console.log('Accountable has stopped.')
    process.exit(0)
  }
  stop('Accountable has stopped because part of it did. The reason is above.')
}
