import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { expect, test } from 'vitest'
import type { Deal, DealImpact, Entry } from '../../../api/types'
import { deal, entry, fakeServer, show } from '../../../test-utils'
import { DealPage } from './DealPage'

const IMPACT: DealImpact = { activities: 2, open_follow_ups: 0, stage_changes: 0, won: null }
const BROKEN = { status: 500, body: { message: 'Something went wrong.' } }

/** A server holding these deals, which remembers what it is sent. */
function dealServer(deals: Deal[], entries: Entry[] = []) {
  const state = { deals, entries, timelineWorks: true }
  const calls = fakeServer(({ method, address, body }) => {
    if (address === '/organizations' || address === '/contacts') return { body: [] }
    if (method === 'POST') {
      const added = entry({ id: 50, contact_id: null, ...(body as Partial<Entry>) })
      state.entries = [added, ...state.entries]
      return { status: 201, body: added }
    }
    const [, kind, idText, part] = address.split('/')
    const id = Number(idText)
    if (kind === 'activities') {
      state.entries = state.entries.filter((each) => each.id !== id)
      return { status: 204 }
    }
    const found = state.deals.find((each) => each.id === id)
    if (!found) return { status: 404, body: { message: 'This deal no longer exists.' } }
    if (part === 'timeline') return state.timelineWorks ? { body: state.entries } : BROKEN
    if (part === 'delete-impact') return { body: IMPACT }
    if (method === 'DELETE') {
      state.deals = state.deals.filter((each) => each.id !== id)
      return { status: 204 }
    }
    if (method === 'PATCH') Object.assign(found, body)
    return { body: found }
  })
  const changes = () => calls.filter((call) => call.method !== 'GET')
  return { state, changes }
}

const open = (address = '/deals/1') =>
  show(
    <Routes>
      <Route path="/" element={<p>Where I was before</p>} />
      <Route path="/deals" element={<p>The list of deals</p>} />
      <Route path="/deals/:id" element={<DealPage />} />
    </Routes>,
    address,
  )

const title = (name: string) => screen.findByRole('heading', { level: 1, name })

/** What the Details panel says beside a label. */
const detail = (label: string) => {
  const row = screen.getAllByRole('term').find((term) => term.textContent === label)
  return row?.nextElementSibling
}

test('shows the details, with links to the organization, main contact and list', async () => {
  dealServer([
    deal({
      value: 48_000,
      probability: 35,
      stage: 'Proposal',
      close_date: '2030-03-14',
      organization_id: 4,
      main_contact_id: 9,
      main_contact_name: 'Dana Reyes',
    }),
  ])
  open()
  expect(await title('Warehouse refit')).toBeVisible()
  expect(detail('Value')).toHaveTextContent('$48,000')
  expect(detail('Stage')).toHaveTextContent('Proposal')
  expect(detail('Probability')).toHaveTextContent('35%')
  expect(detail('Expected close date')).toHaveTextContent(/^Mar 14, 2030$/)
  const link = (name: string) => screen.getByRole('link', { name })
  expect(link('Northwind Supply')).toHaveAttribute('href', '/organizations/4')
  expect(link('Dana Reyes')).toHaveAttribute('href', '/contacts/9')
  expect(link('Deals')).toHaveAttribute('href', '/deals')
})

test('unknown details are blank', async () => {
  dealServer([deal({ organization_id: null, organization_name: null })])
  open()
  await title('Warehouse refit')
  for (const label of ['Expected close date', 'Organization', 'Main contact']) {
    expect(detail(label)).toHaveTextContent(/^$/)
  }
})

test.each([
  ['Won', 'Date won'],
  ['Lost', 'Date lost'],
] as const)('the date of a %s deal is called "%s"', async (stage, label) => {
  dealServer([deal({ stage, close_date: '2026-03-14' })])
  open()
  await title('Warehouse refit')
  expect(detail(label)).toHaveTextContent('Mar 14, 2026')
  expect(detail('Expected close date')).toBeUndefined()
})

test('a late deal says so beside its date', async () => {
  dealServer([deal({ close_date: '2026-03-14', late: true })])
  open()
  await title('Warehouse refit')
  expect(detail('Expected close date')).toHaveTextContent('Late')
})

test('an activity logged here belongs to the deal and joins its timeline', async () => {
  const { changes } = dealServer([deal()])
  open()
  expect(await screen.findByText(/Nothing has happened yet/)).toBeVisible()
  await userEvent.click(screen.getByRole('radio', { name: 'Call' }))
  await userEvent.type(screen.getByLabelText('What happened'), 'Agreed the price')
  await userEvent.click(screen.getByRole('button', { name: 'Save call' }))
  expect(await screen.findByRole('button', { name: 'Edit call' })).toBeVisible()
  expect(screen.getByText('Agreed the price')).toBeVisible()
  expect(changes()).toEqual([
    {
      method: 'POST',
      address: '/activities',
      body: { type: 'Call', description: 'Agreed the price', follow_up_date: null, deal_id: 1 },
    },
  ])
})

test('deleting an activity takes only that one off the timeline', async () => {
  const { changes } = dealServer(
    [deal()],
    [entry({ id: 3, description: 'First call' }), entry({ id: 4, type: 'Note' })],
  )
  open()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete call' }))
  const question = screen.getByRole('alertdialog')
  await userEvent.click(within(question).getByRole('button', { name: 'Delete call' }))
  await waitFor(() => expect(screen.queryByText('First call')).toBeNull())
  expect(screen.getByRole('button', { name: 'Delete note' })).toBeVisible()
  expect(changes()).toMatchObject([{ method: 'DELETE', address: '/activities/3' }])
})

test('Edit saves the deal and the page shows the change', async () => {
  const { changes } = dealServer([deal()])
  open()
  await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
  const dialog = screen.getByRole('dialog', { name: 'Edit deal' })
  const name = within(dialog).getByLabelText(/^Name/)
  await userEvent.clear(name)
  await userEvent.type(name, 'Bigger refit')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Save deal' }))
  expect(await title('Bigger refit')).toBeVisible()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(changes()).toEqual([
    { method: 'PATCH', address: '/deals/1', body: { name: 'Bigger refit' } },
  ])
})

test('Delete asks first, and Cancel keeps the deal', async () => {
  const { changes } = dealServer([deal()])
  open()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
  expect(screen.getByRole('alertdialog')).toHaveAccessibleName('Delete Warehouse refit?')
  expect(await screen.findByText('Its 2 activities will be deleted.')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(await title('Warehouse refit')).toBeVisible()
  expect(changes()).toEqual([])
})

test('deleting goes to the list, and Back skips the page that has gone', async () => {
  const { changes } = dealServer([deal()])
  const { router } = open('/')
  await router.navigate('/deals/1')
  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
  await screen.findByText(/Its 2 activities/)
  await userEvent.click(screen.getByRole('button', { name: 'Delete deal' }))
  expect(await screen.findByText('The list of deals')).toBeVisible()
  expect(changes()).toMatchObject([{ method: 'DELETE', address: '/deals/1' }])
  await router.navigate(-1)
  expect(await screen.findByText('Where I was before')).toBeVisible()
})

test.each(['/deals/99', '/deals/1abc'])('nothing is found at %s', async (address) => {
  dealServer([deal()])
  open(address)
  expect(await title('Page not found')).toBeVisible()
  expect(screen.getByText('This deal no longer exists.')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Go to the dashboard' })).toHaveAttribute('href', '/')
})

test('a timeline that fails to load leaves the details, and can be tried again', async () => {
  const { state } = dealServer([deal()], [entry()])
  state.timelineWorks = false
  open()
  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
  expect(detail('Value')).toHaveTextContent('$1,000')
  state.timelineWorks = true
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByText('Talked it through')).toBeVisible()
  expect(screen.queryByRole('alert')).toBeNull()
})

test('a half-typed note does not follow to another deal', async () => {
  dealServer([deal(), deal({ id: 2, name: 'Lab audit' })])
  const { router } = open('/deals/2')
  // Seen once already, so it shows again at once, with no gap while it loads.
  await title('Lab audit')
  await router.navigate('/deals/1')
  await title('Warehouse refit')
  await userEvent.type(screen.getByLabelText('What happened'), 'About the refit')
  await router.navigate('/deals/2')
  await title('Lab audit')
  expect(screen.getByLabelText('What happened')).toHaveValue('')
})
