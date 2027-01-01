import { useQuery } from '@tanstack/react-query'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { request } from '../api/client'
import { DealPage } from '../pages/crm/deals/DealPage'
import { fakeServer, show } from '../test-utils'
import { Loaded } from './Loaded'

function Figure() {
  const query = useQuery({ queryKey: ['x'], queryFn: () => request<number>('GET', '/figure') })
  return <Loaded query={query}>{(figure) => <p>Figure: {figure}</p>}</Loaded>
}

test("a record's page that fails to load still has the button for light and dark mode", async () => {
  fakeServer(() => ({ status: 500, body: { message: 'Something went wrong.' } }))
  show(<DealPage />, '/deals/1')
  expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeVisible()
  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
  expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeVisible()
})

test('figures that could not be reloaded are marked as possibly out of date', async () => {
  let working = true
  fakeServer(() =>
    working ? { body: 7 } : { status: 500, body: { message: 'Something went wrong.' } },
  )
  const { client } = show(<Figure />)
  expect(await screen.findByText('Figure: 7')).toBeVisible()
  expect(screen.queryByRole('alert')).toBeNull()

  working = false
  await client.invalidateQueries()
  expect(await screen.findByRole('alert')).toHaveTextContent('This may be out of date.')
  expect(screen.getByText('Figure: 7')).toBeVisible()

  working = true
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
})
