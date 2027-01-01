import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRoutes } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { routes } from './routes'
import { contact, deal, fakeServer, organization, show } from './test-utils'

const RECORDS: Record<string, unknown> = {
  '/organizations': [],
  '/organizations/1': { ...organization(), contacts: [], deals: [] },
  '/contacts': [],
  '/contacts/1': { ...contact(), deals: [] },
  '/contacts/1/timeline': [],
  '/deals': [],
  '/deals/1': deal(),
  '/deals/1/timeline': [],
  '/pipeline': { columns: [], open: { count: 0, value: 0, expected_cents: 0 } },
}

const App = () => useRoutes(routes)

beforeEach(() => {
  // Returning to the top of a new page is something jsdom can't do.
  vi.stubGlobal('scrollTo', () => {})
  fakeServer(({ address }) =>
    address in RECORDS
      ? { body: RECORDS[address] }
      : { status: 500, body: { message: 'Something went wrong.' } },
  )
})

const title = (name: string) => screen.findByRole('heading', { level: 1, name })

test.each([
  ['/', 'Dashboard'],
  ['/organizations', 'Organizations'],
  ['/organizations/1', 'Northwind Supply'],
  ['/contacts', 'Contacts'],
  ['/contacts/1', 'Dana Reyes'],
  ['/deals', 'Deals'],
  ['/deals/1', 'Warehouse refit'],
  ['/pipeline', 'Pipeline'],
])('%s opens %s, with the sidebar beside it', async (address, name) => {
  show(<App />, address)
  expect(await title(name)).toBeVisible()
  expect(screen.getByRole('navigation', { name: 'Sections' })).toBeVisible()
  await waitFor(() => expect(document.title).toBe(`${name} - Accountable`))
})

test('an unknown address says so, with a way back to the dashboard', async () => {
  show(<App />, '/deals/1/nowhere')
  expect(await title('Page not found')).toBeVisible()
  expect(screen.getByText('There is nothing at this address.')).toBeVisible()
  await userEvent.click(screen.getByRole('link', { name: 'Go to the dashboard' }))
  expect(await title('Dashboard')).toBeVisible()
})

test('the sidebar moves between sections', async () => {
  const { router } = show(<App />)
  await userEvent.click(screen.getByRole('link', { name: 'Pipeline' }))
  expect(await title('Pipeline')).toBeVisible()
  expect(router.state.location.pathname).toBe('/pipeline')
})
