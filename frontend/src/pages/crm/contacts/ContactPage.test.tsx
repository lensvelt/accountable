import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { expect, test } from 'vitest'
import { contact, deal, entry, fakeServer, organization, show } from '../../../test-utils'
import { ContactPage } from './ContactPage'

const DANA = contact({
  organization_id: 1,
  organization_name: 'Northwind Supply',
  job_title: 'Director',
  email: 'dana@example.com',
  phone: '555 0100',
  status: 'Customer',
})
const REFIT = deal({ value: 48_000, stage: 'Proposal', close_date: '2026-03-14', late: true })

type Replies = Record<string, { status?: number; body?: unknown }>

function open(address = '/contacts/1', changes: Replies = {}) {
  const replies: Replies = {
    'GET /contacts': { body: [DANA] },
    'GET /contacts/1': { body: { ...DANA, deals: [REFIT] } },
    'GET /contacts/1/timeline': { body: [] },
    'GET /contacts/2': { body: { ...contact({ id: 2, name: 'Tom Abbott' }), deals: [] } },
    'GET /contacts/2/timeline': { body: [] },
    'GET /organizations': { body: [organization()] },
    ...changes,
  }
  const missing = { status: 404, body: { message: 'This contact no longer exists.' } }
  const calls = fakeServer((call) => replies[`${call.method} ${call.address}`] ?? missing)
  const page = (
    <Routes>
      <Route path="/contacts" element={<p>The list of contacts</p>} />
      <Route path="/contacts/:id" element={<ContactPage />} />
    </Routes>
  )
  return { ...show(page, address), calls, replies }
}

const title = (name: string) => screen.findByRole('heading', { level: 1, name })
const detail = (label: string) =>
  screen.getByText(label, { selector: 'dt' }).nextElementSibling as HTMLElement
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

test('shows the contact’s details, with links to their organization and email', async () => {
  open()
  expect(await title('Dana Reyes')).toBeVisible()
  expect(detail('Status')).toHaveTextContent('Customer')
  expect(detail('Job title')).toHaveTextContent('Director')
  expect(detail('Phone')).toHaveTextContent('555 0100')
  expect(within(detail('Organization')).getByRole('link')).toHaveAttribute(
    'href',
    '/organizations/1',
  )
  expect(detail('Organization')).toHaveTextContent('Northwind Supply')
  expect(screen.getByRole('link', { name: 'dana@example.com' })).toHaveAttribute(
    'href',
    'mailto:dana@example.com',
  )
  expect(screen.getByRole('link', { name: 'Contacts' })).toHaveAttribute('href', '/contacts')
})

test('leaves unknown details blank, and says when there are no deals', async () => {
  open('/contacts/2')
  await title('Tom Abbott')
  for (const label of ['Job title', 'Organization', 'Email', 'Phone']) {
    expect(detail(label)).toBeEmptyDOMElement()
  }
  expect(screen.getByRole('heading', { name: '0 deals' })).toBeVisible()
  expect(screen.getByText('No deals with this contact yet.')).toBeVisible()
})

test('lists their deals, marking a late one', async () => {
  open()
  const link = await screen.findByRole('link', { name: 'Warehouse refit' })
  expect(link).toHaveAttribute('href', '/deals/1')
  expect(screen.getByRole('heading', { name: '1 deal' })).toBeVisible()
  const row = within(screen.getByRole('listitem'))
  for (const text of ['$48,000', 'Northwind Supply', 'Proposal', 'Late', 'Mar 14, 2026']) {
    expect(row.getByText(text)).toBeVisible()
  }
})

test('the timeline names and links to the deal an entry came from', async () => {
  const call = entry({ deal_id: 7, deal_name: 'Office move', contact_id: null })
  open('/contacts/2', { 'GET /contacts/2/timeline': { body: [call] } })
  expect(await screen.findByText('Talked it through')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Office move' })).toHaveAttribute('href', '/deals/7')
})

test('an activity logged here belongs to this contact', async () => {
  const { calls } = open('/contacts/1', { 'POST /activities': { status: 201, body: entry() } })
  await title('Dana Reyes')
  await userEvent.click(screen.getByRole('radio', { name: 'Call' }))
  await userEvent.type(screen.getByLabelText('What happened'), 'Rang back')
  await click('Save call')
  expect(await screen.findByText('Call saved')).toBeVisible()
  expect(calls.find((call) => call.method === 'POST')?.body).toMatchObject({
    type: 'Call',
    description: 'Rang back',
    contact_id: 1,
  })
})

test('a half-typed note does not follow you to another contact', async () => {
  const { router } = open('/contacts/2')
  // Seen once already, so it shows again at once, with no gap while it loads.
  await title('Tom Abbott')
  await act(() => router.navigate('/contacts/1'))
  await title('Dana Reyes')
  await userEvent.type(screen.getByLabelText('What happened'), 'About Dana')
  await act(() => router.navigate('/contacts/2'))
  await title('Tom Abbott')
  expect(screen.getByLabelText('What happened')).toHaveValue('')
})

test('Edit changes the contact, and the page shows it', async () => {
  const { calls, replies } = open('/contacts/1', { 'PATCH /contacts/1': { body: DANA } })
  await title('Dana Reyes')
  await click('Edit')
  const name = within(screen.getByRole('dialog', { name: 'Edit contact' })).getByLabelText(/^Name/)
  await userEvent.clear(name)
  await userEvent.type(name, 'Dana Cole')
  replies['GET /contacts/1'] = { body: { ...DANA, name: 'Dana Cole', deals: [] } }
  await click('Save contact')
  expect(await title('Dana Cole')).toBeVisible()
  expect(screen.queryByRole('dialog', { name: 'Edit contact' })).toBeNull()
  expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ name: 'Dana Cole' })
})

test('Add deal fills in the contact and their organization', async () => {
  open()
  await title('Dana Reyes')
  await click('Add deal')
  const form = within(screen.getByRole('dialog', { name: 'Add deal' }))
  await waitFor(() => expect(form.getByLabelText('Main contact')).toHaveTextContent('Dana Reyes'))
  expect(form.getByLabelText(/^Organization/)).toHaveTextContent('Northwind Supply')
  await click('Cancel')
  expect(screen.queryByRole('dialog', { name: 'Add deal' })).toBeNull()
})

test('deleting goes to the list, and Back does not return to the deleted contact', async () => {
  const { calls, router } = open('/contacts/1', {
    'GET /contacts/1/delete-impact': { body: { deals: 1, activities: 0, open_follow_ups: 0 } },
    'DELETE /contacts/1': { status: 204 },
  })
  await title('Dana Reyes')
  await click('Delete')
  await screen.findByText('Their 1 deal will be kept, with no main contact.')
  await click('Delete contact')
  expect(await screen.findByText('The list of contacts')).toBeVisible()
  expect(screen.getByText('Contact deleted')).toBeVisible()
  expect(calls.some((call) => call.method === 'DELETE')).toBe(true)
  await act(() => router.navigate(-1))
  expect(router.state.location.pathname).toBe('/contacts')
})

test.each(['/contacts/99', '/contacts/1abc', '/contacts/-1', '/contacts/1.5'])(
  '%s is not found',
  async (address) => {
    open(address)
    expect(await title('Page not found')).toBeVisible()
    expect(screen.getByText('This contact no longer exists.')).toBeVisible()
  },
)
