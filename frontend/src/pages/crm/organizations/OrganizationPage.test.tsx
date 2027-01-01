import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { expect, test } from 'vitest'
import { contact, deal, fakeServer, organization, show } from '../../../test-utils'
import { OrganizationPage } from './OrganizationPage'

const NORTHWIND = organization({
  website: 'https://northwind.example.com',
  industry: 'Wholesale',
  notes: 'Pays early',
})
const DANA = contact({ job_title: 'Director', status: 'Customer', organization_id: 1 })
const TOM = contact({ id: 2, name: 'Tom Abbott', organization_id: 1 })
const WON = deal({ value: 48_000, stage: 'Won', close_date: '2026-03-14' })

type Replies = Record<string, { status?: number; body?: unknown }>

function open(address = '/organizations/1', changes: Replies = {}) {
  const replies: Replies = {
    'GET /organizations': { body: [NORTHWIND] },
    'GET /organizations/1': { body: { ...NORTHWIND, contacts: [DANA, TOM], deals: [WON] } },
    'GET /organizations/2': {
      body: { ...organization({ id: 2, name: 'Acorn Foods' }), contacts: [], deals: [] },
    },
    'GET /contacts': { body: [DANA, TOM] },
    ...changes,
  }
  const missing = { status: 404, body: { message: 'This organization no longer exists.' } }
  const calls = fakeServer((call) => replies[`${call.method} ${call.address}`] ?? missing)
  const page = (
    <Routes>
      <Route path="/organizations" element={<p>The list of organizations</p>} />
      <Route path="/organizations/:id" element={<OrganizationPage />} />
    </Routes>
  )
  return { ...show(page, address), calls, replies }
}

const title = (name: string) => screen.findByRole('heading', { level: 1, name })
const detail = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

test('shows the details, with a website that opens in its own tab', async () => {
  open()
  expect(await title('Northwind Supply')).toBeVisible()
  expect(detail('Industry')).toHaveTextContent('Wholesale')
  expect(detail('Notes')).toHaveTextContent('Pays early')
  const website = screen.getByRole('link', { name: 'northwind.example.com' })
  expect(website).toHaveAttribute('href', 'https://northwind.example.com')
  expect(website).toHaveAttribute('target', '_blank')
  expect(screen.getByRole('link', { name: 'Organizations' })).toHaveAttribute(
    'href',
    '/organizations',
  )
})

test('lists its contacts and deals, each linking to its own page', async () => {
  open()
  await title('Northwind Supply')
  expect(screen.getByRole('heading', { name: '2 contacts' })).toBeVisible()
  expect(screen.getByRole('heading', { name: '1 deal' })).toBeVisible()
  const [dana, tom, won] = screen.getAllByRole('listitem')
  expect(within(dana).getByRole('link', { name: 'Dana Reyes' })).toHaveAttribute(
    'href',
    '/contacts/1',
  )
  expect(within(dana).getByText('Director')).toBeVisible()
  expect(within(dana).getByText('Customer')).toBeVisible()
  expect(within(tom).getByRole('link', { name: 'Tom Abbott' })).toHaveAttribute(
    'href',
    '/contacts/2',
  )
  expect(within(tom).getByText('Lead')).toBeVisible()
  expect(within(won).getByRole('link', { name: 'Warehouse refit' })).toHaveAttribute(
    'href',
    '/deals/1',
  )
  for (const text of ['$48,000', 'Won', 'Mar 14, 2026']) {
    expect(within(won).getByText(text)).toBeVisible()
  }
  expect(within(won).queryByText('Late')).toBeNull()
})

test('leaves unknown details blank, and says when nothing is linked', async () => {
  open('/organizations/2')
  await title('Acorn Foods')
  for (const label of ['Industry', 'Website', 'Notes']) {
    expect(detail(label)).toBeEmptyDOMElement()
  }
  expect(screen.getByText('No contacts here yet.')).toBeVisible()
  expect(screen.getByText('No deals here yet.')).toBeVisible()
})

test('Edit changes the organization, and the page shows it', async () => {
  const { calls, replies } = open('/organizations/1', {
    'PATCH /organizations/1': { body: NORTHWIND },
  })
  await title('Northwind Supply')
  await click('Edit')
  const form = within(screen.getByRole('dialog', { name: 'Edit organization' }))
  await userEvent.type(form.getByLabelText(/^Name/), ' Ltd')
  replies['GET /organizations/1'] = {
    body: { ...NORTHWIND, name: 'Northwind Supply Ltd', contacts: [], deals: [] },
  }
  await click('Save organization')
  expect(await title('Northwind Supply Ltd')).toBeVisible()
  expect(screen.queryByRole('dialog', { name: 'Edit organization' })).toBeNull()
  expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({
    name: 'Northwind Supply Ltd',
  })
})

test('Add contact fills in this organization, and the page lists the new contact', async () => {
  const added = contact({ id: 3, name: 'Zoe Park', organization_id: 1 })
  const { calls, replies } = open('/organizations/1', {
    'POST /contacts': { status: 201, body: added },
  })
  await title('Northwind Supply')
  await click('Add contact')
  const form = within(screen.getByRole('dialog', { name: 'Add contact' }))
  await waitFor(() =>
    expect(form.getByLabelText('Organization')).toHaveTextContent('Northwind Supply'),
  )
  await userEvent.type(form.getByLabelText(/^Name/), 'Zoe Park')
  replies['GET /organizations/1'] = { body: { ...NORTHWIND, contacts: [added], deals: [] } }
  await click('Save contact')
  expect(await screen.findByRole('link', { name: 'Zoe Park' })).toBeVisible()
  expect(calls.find((call) => call.method === 'POST')?.body).toMatchObject({
    name: 'Zoe Park',
    organization_id: 1,
  })
})

test('Add deal fills in this organization', async () => {
  open()
  await title('Northwind Supply')
  await click('Add deal')
  const form = within(screen.getByRole('dialog', { name: 'Add deal' }))
  await waitFor(() =>
    expect(form.getByLabelText(/^Organization/)).toHaveTextContent('Northwind Supply'),
  )
  await click('Cancel')
  expect(screen.queryByRole('dialog', { name: 'Add deal' })).toBeNull()
})

test('deleting goes to the list, and Back does not return to the deleted page', async () => {
  const { calls, router } = open('/organizations/1', {
    'GET /organizations/1/delete-impact': { body: { contacts: 2, deals: 1 } },
    'DELETE /organizations/1': { status: 204 },
  })
  await title('Northwind Supply')
  await click('Delete')
  await screen.findByText('Its 2 contacts and 1 deal will be kept, with no organization.')
  await click('Delete organization')
  expect(await screen.findByText('The list of organizations')).toBeVisible()
  expect(screen.getByText('Organization deleted')).toBeVisible()
  expect(calls.some((call) => call.method === 'DELETE')).toBe(true)
  await act(() => router.navigate(-1))
  expect(router.state.location.pathname).toBe('/organizations')
})

test.each(['/organizations/99', '/organizations/1abc'])('%s is not found', async (address) => {
  open(address)
  expect(await title('Page not found')).toBeVisible()
  expect(screen.getByText('This organization no longer exists.')).toBeVisible()
})
