import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import type { Card, Pipeline, Stage } from '../../../api/types'
import { totals } from '../../../lib/pipeline'
import { isClosed, STAGES } from '../../../lib/stages'
import { deal, fakeServer, organization, show } from '../../../test-utils'
import { PipelinePage } from './PipelinePage'

const pipeline = (cards: Card[]): Pipeline => ({
  columns: STAGES.map((stage) => {
    const deals = cards.filter((card) => card.stage === stage)
    return { stage, ...totals(deals), deals }
  }),
  open: totals(cards.filter((card) => !isClosed(card.stage))),
})

const OPEN = deal({ id: 1, name: 'Warehouse refit', value: 1005, probability: 50 })
const WON = deal({ id: 2, name: 'Lab audit', stage: 'Won', value: 9000, probability: 100 })

function open() {
  let cards: Card[] = [OPEN, WON]
  const calls = fakeServer(({ method, address, body }) => {
    if (address === '/pipeline') return { body: pipeline(cards) }
    if (address === '/organizations') return { body: [organization()] }
    if (method === 'GET') return { body: [] }
    const added = { ...deal({ id: 9 }), ...(body as Partial<Card>) }
    cards = [added, ...cards]
    return { status: 201, body: added }
  })
  show(<PipelinePage />)
  return () => calls.filter((call) => call.method !== 'GET')
}

const column = (stage: Stage) => screen.findByRole('region', { name: stage })
const stageBox = () =>
  within(screen.getByRole('dialog', { name: 'Add deal' })).getByLabelText('Stage')

test('the figures under the title count open deals only, rounded to the dollar', async () => {
  open()
  await column('Won')
  // Half of $1,005 is $502.50.
  expect(screen.getByTestId('open-totals')).toHaveTextContent('$1,005 open, $503 expected revenue')
})

test('the main Add deal button starts at New, and Cancel closes the form', async () => {
  const changes = open()
  await column('New')
  await userEvent.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(stageBox()).toHaveValue('New')
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(changes()).toEqual([])
})

test("a column's Add deal button starts there, and the board shows the new deal", async () => {
  const changes = open()
  await column('Proposal')
  await userEvent.click(screen.getByRole('button', { name: 'Add deal in Proposal' }))
  expect(stageBox()).toHaveValue('Proposal')
  await userEvent.type(screen.getByLabelText(/^Name/), 'New roof')
  await userEvent.type(screen.getByLabelText(/^Value/), '700')
  await userEvent.click(screen.getByLabelText(/^Organization/))
  await userEvent.click(await screen.findByRole('option', { name: 'Northwind Supply' }))
  await userEvent.click(screen.getByRole('button', { name: 'Save deal' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(
    await within(await column('Proposal')).findByRole('heading', { name: 'New roof' }),
  ).toBeVisible()
  expect(screen.getByTestId('open-totals')).toHaveTextContent('$1,705 open')
  expect(changes()).toMatchObject([
    {
      method: 'POST',
      address: '/deals',
      body: { name: 'New roof', stage: 'Proposal', organization_id: 1 },
    },
  ])
})

test('a board that cannot be loaded says why and shows no figures', async () => {
  fakeServer(() => ({ status: 500, body: { message: 'Something went wrong.' } }))
  show(<PipelinePage />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
  expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible()
  expect(screen.getByTestId('open-totals')).toBeEmptyDOMElement()
})
