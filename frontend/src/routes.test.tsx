import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRoutes } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { useSignIn } from './lib/signIn'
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
])('%s opens %s, with the sidebar and the top bar', async (address, name) => {
  show(<App />, address)
  expect(await title(name)).toBeVisible()
  expect(screen.getByRole('navigation', { name: 'Sections' })).toBeVisible()
  expect(screen.getByRole('button', { name: /^Menu/ })).toBeVisible()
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

test.each(['/', '/organizations', '/contacts/1', '/pipeline', '/nowhere'])(
  'signed out, %s shows only the sign-in screen and asks for nothing',
  (address) => {
    vi.mocked(useSignIn).mockReturnValueOnce({ state: 'out', ended: false })
    const fetched = vi.fn()
    vi.stubGlobal('fetch', fetched)
    show(<App />, address)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Accountable')
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeVisible()
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
    expect(fetched).not.toHaveBeenCalled()
  },
)

test('until it is known whether anyone is signed in, nothing is shown', () => {
  vi.mocked(useSignIn).mockReturnValueOnce({ state: 'checking' })
  const { container } = show(<App />)
  expect(container.querySelector('h1, form, nav')).toBeNull()
})
