import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { fakeServer, organization, show } from '../../../test-utils'
import { OrganizationsPage } from './OrganizationsPage'

const NORTHWIND = organization({
  website: 'https://northwind.example.com',
  industry: 'Wholesale',
  notes: 'Pays early',
  contact_count: 4,
  open_deal_count: 3,
  open_value: 48_000,
})
const ACORN = organization({ id: 2, name: 'Acorn Foods', open_value: 9000, industry: 'Catering' })
const BIRCH = organization({ id: 3, name: 'Birch Legal', industry: 'Wholesale' })

type Reply = { status?: number; body?: unknown }
type Replies = Record<string, Reply | Promise<Reply>>

function open(changes: Replies = {}) {
  const replies: Replies = {
    'GET /organizations': { body: [NORTHWIND, ACORN, BIRCH] },
    ...changes,
  }
  const calls = fakeServer((call) => replies[`${call.method} ${call.address}`] ?? { status: 404 })
  return { ...show(<OrganizationsPage />, '/organizations'), calls, replies }
}

const cells = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .slice(0, 6)
    .map((cell) => cell.textContent)
const rows = async () => (await screen.findAllByRole('row')).slice(1)
const names = async () => (await rows()).map((row) => cells(row)[0])
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

test('lists every organization by name, leaving unknown values blank', async () => {
  open()
  expect((await rows()).map(cells)).toEqual([
    ['Acorn Foods', 'Catering', '', '0', '0', '$9,000'],
    ['Birch Legal', 'Wholesale', '', '0', '0', '$0'],
    ['Northwind Supply', 'Wholesale', 'northwind.example.com', '4', '3', '$48,000'],
  ])
  expect(screen.getByRole('status')).toHaveTextContent(/^3 organizations$/)
  expect(screen.getByRole('link', { name: 'Acorn Foods' })).toHaveAttribute(
    'href',
    '/organizations/2',
  )
})

test('open value sorts by amount', async () => {
  open()
  await rows()
  await click('Open value')
  await waitFor(async () =>
    expect(await names()).toEqual(['Birch Legal', 'Acorn Foods', 'Northwind Supply']),
  )
})

test('the search looks at the website as it is shown', async () => {
  open()
  await rows()
  await userEvent.type(screen.getByRole('searchbox'), 'northwind.ex')
  await waitFor(async () => expect(await names()).toEqual(['Northwind Supply']))
  await userEvent.clear(screen.getByRole('searchbox'))
  await userEvent.type(screen.getByRole('searchbox'), 'https')
  expect(await screen.findByText('No organizations match.')).toBeVisible()
})

test('a new organization is saved, then listed', async () => {
  const added = organization({ id: 4, name: 'Zenith Labs' })
  const { calls, replies } = open({
    'POST /organizations': { status: 201, body: { ...added, contacts: [], deals: [] } },
  })
  await rows()
  await click('Add organization')
  const form = within(screen.getByRole('dialog', { name: 'Add organization' }))
  // Pasted, because typing each letter takes the computer a second.
  const fill = async (label: string | RegExp, text: string) => {
    form.getByLabelText(label).focus()
    await userEvent.paste(text)
  }
  await fill(/^Name/, 'Zenith Labs')
  await fill('Website', 'zenith.example.com')
  await fill('Industry', 'Science')
  await fill('Notes', 'Met at a fair')

  replies['GET /organizations'] = { body: [NORTHWIND, added] }
  await userEvent.click(form.getByRole('button', { name: 'Save organization' }))
  expect(await screen.findByRole('link', { name: 'Zenith Labs' })).toBeVisible()
  expect(screen.getByText('Organization saved')).toBeVisible()
  expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
    name: 'Zenith Labs',
    website: 'zenith.example.com',
    industry: 'Science',
    notes: 'Met at a fair',
  })
})

test('suggests each industry already in use once, in order', async () => {
  open()
  await rows()
  await click('Add organization')
  const list = screen.getByLabelText<HTMLInputElement>('Industry').list
  expect([...(list?.options ?? [])].map((option) => option.value)).toEqual([
    'Catering',
    'Wholesale',
  ])
})

test('a row’s Edit opens that organization, and sends only what changed', async () => {
  const { calls } = open({ 'PATCH /organizations/1': { body: NORTHWIND } })
  await rows()
  await click('Edit Northwind Supply')
  const form = within(screen.getByRole('dialog', { name: 'Edit organization' }))
  expect(form.getByLabelText(/^Name/)).toHaveValue('Northwind Supply')
  expect(form.getByLabelText('Website')).toHaveValue('https://northwind.example.com')
  expect(form.getByLabelText('Industry')).toHaveValue('Wholesale')
  expect(form.getByLabelText('Notes')).toHaveValue('Pays early')
  await userEvent.clear(form.getByLabelText('Notes'))
  await userEvent.click(form.getByRole('button', { name: 'Save organization' }))
  await waitFor(() =>
    expect(screen.queryByRole('dialog', { name: 'Edit organization' })).toBeNull(),
  )
  expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ notes: '' })
})

test('a row’s Delete says what will be kept, then removes that organization', async () => {
  let showNumbers: (numbers: Reply) => void = () => {}
  const numbers = new Promise<Reply>((resolve) => (showNumbers = resolve))
  const { calls, replies } = open({
    'GET /organizations/1/delete-impact': numbers,
    'DELETE /organizations/1': { status: 204 },
  })
  await rows()
  await click('Delete Northwind Supply')
  expect(screen.getByRole('alertdialog')).toHaveAccessibleName('Delete Northwind Supply?')
  expect(screen.getByRole('button', { name: 'Delete organization' })).toBeDisabled()

  showNumbers({ body: { contacts: 4, deals: 3 } })
  expect(
    await screen.findByText('Its 4 contacts and 3 deals will be kept, with no organization.'),
  ).toBeVisible()

  replies['GET /organizations'] = { body: [ACORN, BIRCH] }
  await click('Delete organization')
  await waitFor(async () => expect(await names()).toEqual(['Acorn Foods', 'Birch Legal']))
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(calls.filter((call) => call.method === 'DELETE')).toHaveLength(1)
})

test('cancelling a delete keeps the organization', async () => {
  const { calls } = open({
    'GET /organizations/2/delete-impact': { body: { contacts: 0, deals: 0 } },
  })
  await rows()
  await click('Delete Acorn Foods')
  expect(await screen.findByText('Nothing is linked to it.')).toBeVisible()
  await click('Cancel')
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(await names()).toContain('Acorn Foods')
  expect(calls.every((call) => call.method === 'GET')).toBe(true)
})
