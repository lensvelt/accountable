import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { contact, fakeServer, organization, show } from '../../../test-utils'
import { ContactsPage } from './ContactsPage'

const DANA = contact({
  organization_id: 1,
  organization_name: 'Northwind Supply',
  job_title: 'Director',
  email: 'dana@example.com',
  phone: '555 0100',
  status: 'Customer',
})
const TOM = contact({ id: 2, name: 'Tom Abbott', status: 'Qualified' })
const ANA = contact({ id: 3, name: 'Ana Silva', job_title: 'Director' })

type Reply = { status?: number; body?: unknown }
type Replies = Record<string, Reply | Promise<Reply>>

function open(address = '/contacts', changes: Replies = {}) {
  const replies: Replies = {
    'GET /contacts': { body: [DANA, TOM, ANA] },
    'GET /organizations': { body: [organization()] },
    ...changes,
  }
  const calls = fakeServer((call) => replies[`${call.method} ${call.address}`] ?? { status: 404 })
  return { ...show(<ContactsPage />, address), calls, replies }
}

const cells = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .slice(0, 6)
    .map((cell) => cell.textContent)
const rows = async () => (await screen.findAllByRole('row')).slice(1)
const names = async () => (await rows()).map((row) => cells(row)[0])
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

test('lists every contact by name, leaving unknown values blank', async () => {
  open()
  expect((await rows()).map(cells)).toEqual([
    ['Ana Silva', '', 'Director', '', '', 'Lead'],
    ['Dana Reyes', 'Northwind Supply', 'Director', 'dana@example.com', '555 0100', 'Customer'],
    ['Tom Abbott', '', '', '', '', 'Qualified'],
  ])
  expect(screen.getByRole('status')).toHaveTextContent(/^3 contacts$/)
  expect(screen.getByRole('link', { name: 'Dana Reyes' })).toHaveAttribute('href', '/contacts/1')
})

test('statuses sort as Lead, Qualified, Customer', async () => {
  open()
  await rows()
  await click('Status')
  await waitFor(async () =>
    expect(await names()).toEqual(['Ana Silva', 'Tom Abbott', 'Dana Reyes']),
  )
})

test('the status filter works with the search, and both can be cleared', async () => {
  const { router } = open()
  await rows()
  await userEvent.click(screen.getByRole('radio', { name: 'Lead' }))
  await waitFor(async () => expect(await names()).toEqual(['Ana Silva']))
  expect(router.state.location.search).toBe('?status=Lead')
  expect(screen.getByRole('status')).toHaveTextContent('1 of 3 contacts')

  await userEvent.type(screen.getByRole('searchbox'), 'dana')
  expect(await screen.findByText('No contacts match.')).toBeVisible()
  await click('Clear search and filter')
  await waitFor(async () => expect(await names()).toHaveLength(3))
  expect(screen.getByRole('radio', { name: 'All' })).toBeChecked()
  expect(router.state.location.search).toBe('')
})

test('choosing All shows everyone again and keeps the search', async () => {
  const { router } = open('/contacts?status=Customer&q=director')
  expect(await names()).toEqual(['Dana Reyes'])
  await userEvent.click(screen.getByRole('radio', { name: 'All' }))
  await waitFor(async () => expect(await names()).toEqual(['Ana Silva', 'Dana Reyes']))
  expect(router.state.location.search).toBe('?q=director')
})

test('a status that does not exist in the address shows everyone', async () => {
  open('/contacts?status=Nobody')
  expect(await names()).toHaveLength(3)
  expect(screen.getByRole('radio', { name: 'All' })).toBeChecked()
})

test('a new contact is saved as a lead at the chosen organization, then listed', async () => {
  const added = contact({ id: 4, name: 'Zoe Park', organization_name: 'Northwind Supply' })
  const { calls, replies } = open('/contacts', {
    'POST /contacts': { status: 201, body: { ...added, deals: [] } },
  })
  await rows()
  await click('Add contact')
  const form = within(screen.getByRole('dialog', { name: 'Add contact' }))
  expect(form.getByLabelText('Status')).toHaveValue('Lead')
  await userEvent.type(form.getByLabelText(/^Name/), 'Zoe Park')
  await userEvent.type(form.getByLabelText('Phone'), '555 0199')
  await userEvent.click(form.getByLabelText('Organization'))
  await userEvent.click(await screen.findByRole('option', { name: 'Northwind Supply' }))

  replies['GET /contacts'] = { body: [DANA, TOM, ANA, added] }
  await userEvent.click(form.getByRole('button', { name: 'Save contact' }))
  expect(await screen.findByRole('link', { name: 'Zoe Park' })).toBeVisible()
  expect(screen.queryByRole('dialog', { name: 'Add contact' })).toBeNull()
  expect(calls.find((call) => call.method === 'POST')).toEqual({
    method: 'POST',
    address: '/contacts',
    body: {
      name: 'Zoe Park',
      job_title: '',
      organization_id: 1,
      email: '',
      phone: '555 0199',
      status: 'Lead',
    },
  })
})

test('a row’s Edit opens that contact, and sends only what changed', async () => {
  const { calls } = open('/contacts', { 'PATCH /contacts/1': { body: { ...DANA, deals: [] } } })
  await rows()
  await click('Edit Dana Reyes')
  const form = within(screen.getByRole('dialog', { name: 'Edit contact' }))
  expect(form.getByLabelText(/^Name/)).toHaveValue('Dana Reyes')
  expect(form.getByLabelText('Job title')).toHaveValue('Director')
  expect(form.getByLabelText('Email')).toHaveValue('dana@example.com')
  expect(form.getByLabelText('Phone')).toHaveValue('555 0100')
  await waitFor(() =>
    expect(form.getByLabelText('Organization')).toHaveTextContent('Northwind Supply'),
  )

  await userEvent.selectOptions(form.getByLabelText('Status'), 'Lead')
  await userEvent.click(form.getByRole('button', { name: 'Clear organization' }))
  await userEvent.click(form.getByRole('button', { name: 'Save contact' }))
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit contact' })).toBeNull())
  expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
    status: 'Lead',
    organization_id: null,
  })
})

test('a problem with the organization is shown beside it', async () => {
  const gone = 'That organization no longer exists. Choose another.'
  open('/contacts', {
    'POST /contacts': {
      status: 422,
      body: { message: 'Check the form.', errors: { organization_id: gone } },
    },
  })
  await rows()
  await click('Add contact')
  await click('Save contact')
  await waitFor(() =>
    expect(screen.getByLabelText('Organization')).toHaveAccessibleDescription(gone),
  )
})

test('a row’s Delete says what will happen, then removes that contact', async () => {
  let showNumbers: (numbers: Reply) => void = () => {}
  const numbers = new Promise<Reply>((resolve) => (showNumbers = resolve))
  const { calls, replies } = open('/contacts', {
    'GET /contacts/1/delete-impact': numbers,
    'DELETE /contacts/1': { status: 204 },
  })
  await rows()
  await click('Delete Dana Reyes')
  expect(screen.getByRole('alertdialog')).toHaveAccessibleName('Delete Dana Reyes?')
  expect(screen.getByRole('button', { name: 'Delete contact' })).toBeDisabled()

  showNumbers({ body: { deals: 2, activities: 5, open_follow_ups: 1 } })
  expect(await screen.findByText('Their 2 deals will be kept, with no main contact.')).toBeVisible()
  expect(
    screen.getByText(
      '5 activities logged on this contact will be deleted, including 1 open follow-up.',
    ),
  ).toBeVisible()

  replies['GET /contacts'] = { body: [TOM, ANA] }
  await click('Delete contact')
  await waitFor(async () => expect(await names()).toEqual(['Ana Silva', 'Tom Abbott']))
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(calls.filter((call) => call.method === 'DELETE')).toHaveLength(1)
})

test('cancelling a delete keeps the contact', async () => {
  const { calls } = open('/contacts', {
    'GET /contacts/2/delete-impact': { body: { deals: 0, activities: 0, open_follow_ups: 0 } },
  })
  await rows()
  await click('Delete Tom Abbott')
  expect(await screen.findByText('Nothing is linked to this contact.')).toBeVisible()
  await click('Cancel')
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(await names()).toContain('Tom Abbott')
  expect(calls.every((call) => call.method === 'GET')).toBe(true)
})
