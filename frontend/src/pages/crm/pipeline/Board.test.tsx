import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import type { Card, Pipeline, Stage } from '../../../api/types'
import { moveCard, totals, type Move } from '../../../lib/pipeline'
import { STAGES, USUAL_PROBABILITY } from '../../../lib/stages'
import { fakeServer, show } from '../../../test-utils'
import { PipelinePage } from './PipelinePage'

const card = (id: number, name: string, stage: Stage): Card => ({
  id,
  name,
  organization_name: 'Northwind Supply',
  stage,
  value: 1000 * id,
  probability: USUAL_PROBABILITY[stage],
  close_date: null,
  late: false,
})

const CARDS = [card(1, 'Alpha', 'New'), card(2, 'Beta', 'New'), card(3, 'Gamma', 'Qualified')]

const START: Pipeline = {
  columns: STAGES.map((stage) => {
    const deals = CARDS.filter((each) => each.stage === stage)
    return { stage, ...totals(deals), deals }
  }),
  open: totals(CARDS),
}

/** A server whose saves wait until each is told to succeed or fail. */
function slowServer() {
  let saved = START
  const pending: { finish: () => void; fail: () => void }[] = []
  const calls = fakeServer(({ method, address, body }) => {
    if (method === 'GET') return { body: address === '/pipeline' ? saved : [] }
    return new Promise((resolve) => {
      pending.push({
        finish: () => {
          const move = { id: Number(address.split('/')[2]), ...(body as Omit<Move, 'id'>) }
          saved = moveCard(saved, move, '2026-03-15')
          resolve({ body: saved })
        },
        fail: () => resolve({ status: 500, body: { message: 'Something went wrong.' } }),
      })
    })
  })
  const moves = () => calls.filter(({ method }) => method === 'POST')
  return { pending, moves }
}

const names = (stage: Stage) =>
  within(screen.getByRole('region', { name: stage }))
    .queryAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent)

const press = async (target: Element | Document, code: string) => {
  fireEvent.keyDown(target, { code, key: code })
  // The library starts listening for arrows just after the card is picked up.
  await act(() => new Promise((resolve) => setTimeout(resolve, 5)))
}

async function moveByKeyboard(name: string, ...arrows: string[]) {
  await press(screen.getByRole('link', { name: new RegExp(`^${name}`) }), 'Space')
  for (const arrow of arrows) await press(document, arrow)
  await press(document, 'Space')
}

async function open() {
  const server = slowServer()
  show(<PipelinePage />)
  await screen.findByRole('region', { name: 'New' })
  return server
}

const openTotals = () => screen.getByTestId('open-totals').textContent

test('a move shows at once, with its figures, before it is saved', async () => {
  const { pending, moves } = await open()
  expect(openTotals()).toBe('$6,000 open, $1,050 expected revenue')
  await moveByKeyboard('Alpha', 'ArrowRight', 'ArrowDown')
  expect(names('New')).toEqual(['Beta'])
  expect(names('Qualified')).toEqual(['Gamma', 'Alpha'])
  expect(openTotals()).toBe('$6,000 open, $1,200 expected revenue')
  expect(pending).toHaveLength(1)
  expect(moves()[0]).toMatchObject({
    address: '/deals/1/move',
    body: { stage: 'Qualified', place: 1 },
  })
  await act(async () => pending[0].finish())
  expect(names('Qualified')).toEqual(['Gamma', 'Alpha'])
})

test('a failed save puts the card and figures back, and explains', async () => {
  const { pending } = await open()
  await moveByKeyboard('Alpha', 'ArrowRight')
  expect(names('Qualified')).toEqual(['Alpha', 'Gamma'])
  await act(async () => pending[0].fail())
  await waitFor(() => expect(names('New')).toEqual(['Alpha', 'Beta']))
  expect(names('Qualified')).toEqual(['Gamma'])
  expect(openTotals()).toBe('$6,000 open, $1,050 expected revenue')
  expect(await screen.findByText(/The move wasn't saved/)).toBeVisible()
})

test('two quick moves are saved in turn and end in the right place', async () => {
  const { pending, moves } = await open()
  await moveByKeyboard('Alpha', 'ArrowRight')
  await moveByKeyboard('Beta', 'ArrowRight', 'ArrowDown')
  expect(names('Qualified')).toEqual(['Alpha', 'Beta', 'Gamma'])
  expect(moves()).toHaveLength(1)

  await act(async () => pending[0].finish())
  expect(names('Qualified')).toEqual(['Alpha', 'Beta', 'Gamma'])
  await waitFor(() => expect(moves()).toHaveLength(2))
  await act(async () => pending[1].finish())
  expect(names('Qualified')).toEqual(['Alpha', 'Beta', 'Gamma'])
})

test('when the first of two moves fails, the second stays', async () => {
  const { pending, moves } = await open()
  await moveByKeyboard('Alpha', 'ArrowRight')
  await moveByKeyboard('Beta', 'ArrowRight', 'ArrowRight')
  await act(async () => pending[0].fail())
  await waitFor(() => expect(names('New')).toEqual(['Alpha']))
  expect(names('Proposal')).toEqual(['Beta'])
  await waitFor(() => expect(moves()).toHaveLength(2))
  await act(async () => pending[1].finish())
  expect(names('Proposal')).toEqual(['Beta'])
})

test('when the first of two moves fails, the second still lands below the same card', async () => {
  const { pending, moves } = await open()
  await moveByKeyboard('Alpha', 'ArrowRight')
  await moveByKeyboard('Gamma', 'ArrowLeft')
  expect(names('New')).toEqual(['Beta', 'Gamma'])
  await act(async () => pending[0].fail())
  await waitFor(() => expect(names('New')).toEqual(['Alpha', 'Beta', 'Gamma']))
  await waitFor(() => expect(moves()).toHaveLength(2))
  expect(moves()[1].body).toEqual({ stage: 'New', place: 2 })
  await act(async () => pending[1].finish())
  expect(names('New')).toEqual(['Alpha', 'Beta', 'Gamma'])
})

test('Escape puts the card back, and dropping it where it was saves nothing', async () => {
  const { moves } = await open()
  await press(screen.getByRole('link', { name: /^Alpha/ }), 'Space')
  await press(document, 'ArrowRight')
  await press(document, 'Escape')
  expect(names('New')).toEqual(['Alpha', 'Beta'])
  await moveByKeyboard('Alpha', 'ArrowDown', 'ArrowUp')
  expect(moves()).toHaveLength(0)
})

test('each step is announced', async () => {
  await open()
  const said = () => screen.getByTestId('announcement').textContent
  await press(screen.getByRole('link', { name: /^Alpha/ }), 'Space')
  expect(said()).toBe('Picked up Alpha: New, place 1 of 2.')
  await press(document, 'ArrowRight')
  expect(said()).toBe('Qualified, place 1 of 2.')
  await press(document, 'Space')
  expect(said()).toBe('Dropped: Qualified, place 1 of 2.')
})

test('reaching for the mouse puts back a card held by keyboard', async () => {
  const { moves } = await open()
  await press(screen.getByRole('link', { name: /^Alpha/ }), 'Space')
  await press(document, 'ArrowRight')
  await userEvent.click(screen.getByRole('button', { name: 'Add deal in Won' }))
  expect(await screen.findByRole('dialog')).toBeVisible()
  expect(screen.getByTestId('announcement')).toHaveTextContent('Put back where it was.')
  expect(moves()).toHaveLength(0)
})
