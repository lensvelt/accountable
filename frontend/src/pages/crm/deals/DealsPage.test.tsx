import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import type { Deal } from '../../../api/types'
import { deal, fakeServer, organization, show } from '../../../test-utils'
import { DealsPage } from './DealsPage'

const REFIT = deal({
  id: 1,
  name: 'Warehouse refit',
  main_contact_name: 'Dana Reyes',
  stage: 'Proposal',
  value: 48_000,
  probability: 50,
  close_date: '2030-06-30',
})
const AUDIT = deal({
  id: 2,
  name: 'Lab audit',
  organization_name: 'Fabrikam Labs',
  stage: 'Lost',
  value: 9000,
  probability: 0,
  close_date: '2026-02-01',
})
const UNDATED = deal({ id: 3, name: 'Annual service', stage: 'New', value: 500 })
const LATE = deal({
  id: 4,
  name: 'Van lease',
  stage: 'Negotiation',
  value: 12_000,
  probability: 75,
  close_date: '2026-03-14',
  late: true,
})

function open(deals: Deal[] = [REFIT, AUDIT, UNDATED, LATE]) {
  let saved = deals
  const calls = fakeServer(({ method, address, body }) => {
    const id = Number(address.split('/')[2])
    if (method === 'GET' && address === '/deals') return { body: saved }
    if (address === '/organizations') return { body: [organization()] }
    if (address === '/contacts') return { body: [] }
    if (address.endsWith('/delete-impact')) {
      return { body: { activities: 0, open_follow_ups: 0, stage_changes: 0, won: null } }
    }
    if (method === 'DELETE') {
      saved = saved.filter((each) => each.id !== id)
      return { status: 204 }
    }
    const added = { ...deal({ id: id || 9 }), ...(body as Partial<Deal>) }
    saved = [...saved.filter((each) => each.id !== added.id), added]
    return { body: added }
  })
  show(<DealsPage />)
  return () => calls.filter((call) => call.method !== 'GET')
}

const row = (name: string) => screen.getByRole('link', { name }).closest('tr')!
const namesInOrder = () => screen.getAllByRole('link').map((link) => link.textContent)
const sortBy = (heading: string) => userEvent.click(screen.getByRole('button', { name: heading }))

test('each deal shows its figures, and its name opens its page', async () => {
  open()
  expect(await screen.findByRole('link', { name: 'Warehouse refit' })).toHaveAttribute(
    'href',
    '/deals/1',
  )
  const cells = within(row('Warehouse refit')).getAllByRole('cell')
  expect(cells.slice(0, 7).map((cell) => cell.textContent)).toEqual([
    'Warehouse refit',
    'Northwind Supply',
    'Dana Reyes',
    'Proposal',
    '$48,000',
    '50%',
    'Jun 30, 2030',
  ])
})

test('the earliest close date comes first, and blanks stay last either way', async () => {
  open()
  await screen.findByRole('table')
  expect(namesInOrder()).toEqual(['Lab audit', 'Van lease', 'Warehouse refit', 'Annual service'])
  await sortBy('Close date')
  expect(namesInOrder()).toEqual(['Warehouse refit', 'Van lease', 'Lab audit', 'Annual service'])
})

test('stages sort in pipeline order, and values as numbers', async () => {
  open()
  await screen.findByRole('table')
  await sortBy('Stage')
  expect(namesInOrder()).toEqual(['Annual service', 'Warehouse refit', 'Van lease', 'Lab audit'])
  await sortBy('Value')
  expect(namesInOrder()).toEqual(['Annual service', 'Lab audit', 'Van lease', 'Warehouse refit'])
})

test('only late deals are labeled', async () => {
  open()
  await screen.findByRole('table')
  expect(within(row('Van lease')).getByText('Late')).toBeVisible()
  expect(screen.getAllByText('Late')).toHaveLength(1)
})

test('search looks in text columns, not in numbers or dates', async () => {
  open()
  const search = await screen.findByRole('searchbox', { name: 'Search deals' })
  await userEvent.type(search, 'fabrikam')
  expect(namesInOrder()).toEqual(['Lab audit'])
  expect(screen.getByRole('status')).toHaveTextContent('1 of 4 deals')
  await userEvent.clear(search)
  await userEvent.type(search, '2030')
  expect(screen.getByText('No deals match.')).toBeVisible()
  await userEvent.clear(search)
  await userEvent.type(search, '48000')
  expect(screen.getByText('No deals match.')).toBeVisible()
})

test('Add deal opens an empty form, and the new deal joins the table', async () => {
  const changes = open([])
  expect(await screen.findByText(/No deals yet/)).toBeVisible()
  await userEvent.click(screen.getAllByRole('button', { name: 'Add deal' })[0])
  const dialog = screen.getByRole('dialog', { name: 'Add deal' })
  expect(within(dialog).getByLabelText(/^Name/)).toHaveValue('')
  await userEvent.type(within(dialog).getByLabelText(/^Name/), 'New roof')
  await userEvent.type(within(dialog).getByLabelText(/^Value/), '700')
  await userEvent.click(within(dialog).getByLabelText(/^Organization/))
  await userEvent.click(await screen.findByRole('option', { name: 'Northwind Supply' }))
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save deal' }))
  expect(await screen.findByRole('link', { name: 'New roof' })).toBeVisible()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(changes()).toMatchObject([
    {
      method: 'POST',
      address: '/deals',
      body: { name: 'New roof', value: 700, stage: 'New', organization_id: 1 },
    },
  ])
})

test("a row's Edit changes that deal", async () => {
  const changes = open()
  await userEvent.click(await screen.findByRole('button', { name: 'Edit Lab audit' }))
  const name = within(screen.getByRole('dialog', { name: 'Edit deal' })).getByLabelText(/^Name/)
  expect(name).toHaveValue('Lab audit')
  await userEvent.clear(name)
  await userEvent.type(name, 'Lab review{Enter}')
  expect(await screen.findByRole('link', { name: 'Lab review' })).toBeVisible()
  expect(changes()).toEqual([
    { method: 'PATCH', address: '/deals/2', body: { name: 'Lab review' } },
  ])
})

test("a row's Delete asks, then removes only that deal", async () => {
  const changes = open()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete Van lease' }))
  expect(screen.getByRole('alertdialog')).toHaveAccessibleName('Delete Van lease?')
  expect(await screen.findByText('Nothing is logged on it.')).toBeVisible()
  expect(changes()).toEqual([])
  await userEvent.click(screen.getByRole('button', { name: 'Delete deal' }))
  await waitFor(() =>
    expect(namesInOrder()).toEqual(['Lab audit', 'Warehouse refit', 'Annual service']),
  )
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(changes()).toMatchObject([{ method: 'DELETE', address: '/deals/4' }])
})

test('deals that cannot be loaded are explained, and can be tried again', async () => {
  let working = false
  fakeServer(() =>
    working ? { body: [REFIT] } : { status: 500, body: { message: 'Something went wrong.' } },
  )
  show(<DealsPage />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
  expect(screen.queryByRole('table')).toBeNull()
  working = true
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('link', { name: 'Warehouse refit' })).toBeVisible()
  expect(screen.queryByRole('alert')).toBeNull()
})
