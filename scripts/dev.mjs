// npm run dev: starts the server and the screens together.

import { connect, createServer } from 'node:net'
import { setTimeout as wait } from 'node:timers/promises'
import { setup, stop } from './setup.mjs'

const API_PORT = Number(process.env.ACCOUNTABLE_API_PORT ?? 8000)
const WEB_PORT = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173)
const START_LIMIT_MS = 60_000

function answers(port, host) {
  return new Promise((resolve) => {
    const socket = connect({ port, host, timeout: 1000 })
    const finish = (result) => {
      socket.destroy()
      resolve(result)
    }
    socket.once('connect', () => finish(true))
    socket.once('timeout', () => finish(false))
    socket.once('error', () => finish(false))
  })
}

function canListen(port) {
  return new Promise((resolve) => {
    const server = createServer()
    server.once('error', () => resolve(false))
    server.listen({ port, host: '127.0.0.1', exclusive: true }, () =>
      server.close(() => resolve(true)),
    )
  })
}

// "localhost" can mean either address, so a program on one of them is enough to get in the way.
async function isTaken(port) {
  const inUse = await Promise.all([answers(port, '127.0.0.1'), answers(port, '::1')])
  return inUse.includes(true) || !(await canListen(port))
}

async function checkPorts() {
  for (const port of [API_PORT, WEB_PORT]) {
    if (await isTaken(port)) {
      stop(
        `Port ${port} is already in use, so Accountable can't start.\n` +
          'If Accountable is open in another terminal, use that one or press Ctrl+C there first. ' +
          'Otherwise, close the program that is using the port.',
      )
    }
  }
}

async function untilReady(isStopped) {
  const deadline = Date.now() + START_LIMIT_MS
  while (!isStopped() && Date.now() < deadline) {
    const ready = await Promise.all([
      answers(API_PORT, '127.0.0.1'),
      answers(WEB_PORT, '127.0.0.1'),
    ])
    if (ready.every(Boolean)) return true
    await wait(200)
  }
  return false
}

setup()
await checkPorts()

// Loaded here, not at the top, because the setup may have only just installed it.
const { concurrently } = await import('concurrently')

let stopping = false
let stopped = false
process.on('SIGINT', () => {
  stopping = true
})

console.log('Starting Accountable...')
const { commands, result } = concurrently(
  [
    { name: 'server', command: 'uv run --no-sync python -m backend.app' },
    { name: 'screens', command: 'node node_modules/vite/bin/vite.js frontend' },
  ],
  { killOthersOn: ['success', 'failure'], prefixColors: ['cyan', 'green'] },
)
const finished = result
  .then(
    () => {},
    () => {},
  )
  .then(() => {
    stopped = true
  })

if (await untilReady(() => stopped || stopping)) {
  console.log(`\nAccountable is ready: http://localhost:${WEB_PORT}\nPress Ctrl+C to stop it.\n`)
} else if (!stopped && !stopping) {
  console.error('\nAccountable took too long to start, so it has been stopped.\n')
  commands.forEach((command) => command.kill())
}

await finished
if (stopping) {
  console.log('Accountable has stopped.')
  process.exit(0)
}
stop('Accountable has stopped because one of its two halves did. The reason is above.')
