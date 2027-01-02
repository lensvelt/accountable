import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import type { SearchResults } from '../../../api/search'
import { fakeServer, show } from '../../../test-utils'
import { SearchBox } from './SearchBox'

const NONE = { results: [], total: 0 }
const results = (found: Partial<SearchResults> = {}): SearchResults => ({
  organizations: NONE,
  contacts: NONE,
  deals: NONE,
  ...found,
})
const FOUND = results({
  organizations: {
    results: [{ id: 4, name: 'Halden Freight', detail: 'halden.example.com' }],
    total: 1,
  },
  deals: {
    results: [
      { id: 7, name: 'Halden refit', detail: 'Halden Freight' },
      { id: 8, name: 'Old Halden deal', detail: null },
    ],
    total: 1202,
  },
})

const box = () => screen.getByRole('combobox', { name: 'Find an organization, contact or deal' })
const options = () => screen.findAllByRole('option')
const highlighted = () => screen.getByRole('option', { selected: true })
const expectClosed = () => waitFor(() => expect(screen.queryByRole('option')).toBeNull())

test('results are grouped, with what tells them apart and how many more there are', async () => {
  const calls = fakeServer(() => ({ body: FOUND }))
  show(<SearchBox />)
  expect(calls).toEqual([])
  await userEvent.type(box(), ' hal&den ')
  expect((await options()).map((option) => option.textContent)).toEqual([
    'Halden Freighthalden.example.com',
    'Halden refitHalden Freight',
    'Old Halden deal',
  ])
  expect(calls.at(-1)!.address).toBe('/search?q=hal%26den')
  expect(box()).toHaveAttribute('aria-expanded', 'true')
  expect(screen.queryByText('Contacts')).toBeNull()
  const deals = within(screen.getByRole('group', { name: 'Deals' }))
  expect(deals.getByText('1,200 more deals')).toBeVisible()
  const organizations = within(screen.getByRole('group', { name: 'Organizations' }))
  expect(organizations.queryByText(/more/)).toBeNull()
  expect(screen.getByRole('status')).toHaveTextContent('1,203 results')
})

test('the arrows move across the groups, and Enter opens the one highlighted', async () => {
  fakeServer(() => ({ body: FOUND }))
  const { router } = show(<SearchBox />)
  await userEvent.type(box(), 'halden')
  await options()
  expect(highlighted()).toHaveTextContent('Halden Freight')
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}')
  expect(highlighted()).toHaveTextContent('Halden refit')
  await userEvent.keyboard('{Enter}')
  expect(router.state.location.pathname).toBe('/deals/7')
  expect(box()).toHaveValue('')
  await expectClosed()
})

test('a result can be clicked', async () => {
  fakeServer(() => ({ body: FOUND }))
  const { router } = show(<SearchBox />)
  await userEvent.type(box(), 'halden')
  await options()
  await userEvent.click(screen.getByText('Old Halden deal'))
  expect(router.state.location.pathname).toBe('/deals/8')
  expect(box()).toHaveValue('')
})

test('Escape closes the list and keeps the text, and the down arrow opens it again', async () => {
  fakeServer(() => ({ body: FOUND }))
  const { router } = show(<SearchBox />)
  await userEvent.type(box(), 'halden')
  await options()
  await userEvent.keyboard('{Escape}')
  await expectClosed()
  expect(box()).toHaveValue('halden')
  expect(box()).toHaveAttribute('aria-expanded', 'false')
  await userEvent.keyboard('{Enter}')
  expect(router.state.location.pathname).toBe('/')
  await userEvent.keyboard('{ArrowDown}')
  await options()
  expect(highlighted()).toHaveTextContent('Halden Freight')
})

test('says when nothing is found', async () => {
  fakeServer(() => ({ body: results() }))
  show(<SearchBox />)
  await userEvent.type(box(), 'zzz')
  const list = await screen.findByRole('dialog', { name: 'Search results' })
  expect(list).toHaveTextContent('Nothing found for "zzz"')
  expect(screen.getByRole('status')).toHaveTextContent('Nothing found for "zzz"')
  // There is a message, but no list to move through.
  expect(box()).toHaveAttribute('aria-expanded', 'false')
})

test('says when the search fails', async () => {
  fakeServer(() => ({ status: 500, body: { message: 'Something went wrong.' } }))
  show(<SearchBox />)
  await userEvent.type(box(), 'halden')
  const list = await screen.findByRole('dialog', { name: 'Search results' })
  expect(list).toHaveTextContent('Something went wrong.')
})

test('a slow reply to earlier typing is never shown', async () => {
  let answerFirst: (reply: { body: unknown }) => void = () => {}
  const first = new Promise<{ body: unknown }>((resolve) => (answerFirst = resolve))
  let answerSecond: typeof answerFirst = () => {}
  const second = new Promise<{ body: unknown }>((resolve) => (answerSecond = resolve))
  const calls = fakeServer(({ address }) => (address.endsWith('=ha') ? first : second))
  show(<SearchBox />)
  await userEvent.type(box(), 'ha')
  await waitFor(() => expect(calls).toHaveLength(1))
  await userEvent.type(box(), 'l')
  await waitFor(() => expect(calls).toHaveLength(2))

  const only = (name: string) => ({
    body: results({ contacts: { results: [{ id: 1, name, detail: null }], total: 1 } }),
  })
  answerFirst(only('Hank'))
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(screen.queryByText('Hank')).toBeNull()
  answerSecond(only('Hal'))
  expect(await screen.findByText('Hal')).toBeVisible()

  // The list for "hal" goes at once, before there is an answer about "halo".
  await userEvent.type(box(), 'o')
  expect(screen.queryByText('Hal')).toBeNull()
})

test.each(['{Escape}', '{Tab}'])('results that arrive after %s stay closed', async (key) => {
  let answer: (reply: { body: unknown }) => void = () => {}
  const calls = fakeServer(() => new Promise((resolve) => (answer = resolve)))
  show(<SearchBox />)
  await userEvent.type(box(), 'halden')
  await waitFor(() => expect(calls).toHaveLength(1))
  await userEvent.keyboard(key)
  answer({ body: FOUND })
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(screen.queryByRole('option')).toBeNull()
  await userEvent.click(box())
  await options()
})
