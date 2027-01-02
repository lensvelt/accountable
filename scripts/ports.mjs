// Checks on the ports the app uses. Used by npm run dev and npm start.

import { connect, createServer } from 'node:net'
import { setTimeout as wait } from 'node:timers/promises'
import { stop } from './setup.mjs'

const START_LIMIT_MS = 120_000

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

/** Stops with a plain message if another program is using one of them. */
export async function checkPorts(ports) {
  for (const port of ports) {
    if (await isTaken(port)) {
      stop(
        `Port ${port} is already in use, so Accountable can't start.\n` +
          'If Accountable is open in another terminal, use that one or press Ctrl+C there first. ' +
          'Otherwise, close the program that is using the port.',
      )
    }
  }
}

/** Waits until a program answers on every port. Returns false if that takes too long. */
export async function untilReady(ports, isStopped) {
  const deadline = Date.now() + START_LIMIT_MS
  while (!isStopped() && Date.now() < deadline) {
    const ready = await Promise.all(ports.map((port) => answers(port, '127.0.0.1')))
    if (ready.every(Boolean)) return true
    await wait(200)
  }
  return false
}
