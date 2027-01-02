import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { entry, fakeServer, show } from '../../../test-utils'
import { Timeline } from './Timeline'

const MOVE = entry({
  id: 2,
  type: 'stage_change',
  description: 'Moved from New to Proposal',
  deal_id: 7,
  deal_name: 'Warehouse refit',
})

test('stage changes have no Edit or Delete', () => {
  show(<Timeline entries={[entry(), MOVE]} />)
  const [activity, move] = screen.getAllByRole('listitem')
  expect(within(activity).getByRole('button', { name: 'Edit call' })).toBeVisible()
  expect(within(activity).getByRole('button', { name: 'Delete call' })).toBeVisible()
  expect(move).toHaveTextContent('Moved from New to Proposal')
  expect(within(move).queryByRole('button')).toBeNull()
})

test('each entry names who added it, beside the time in South Africa', () => {
  const moved = { ...MOVE, created_by_name: 'Sam Okoye' }
  show(<Timeline entries={[entry({ happened_at: '2026-03-14T22:30:00Z' }), moved]} />)
  const [activity, move] = screen.getAllByRole('listitem')
  expect(within(activity).getByText('Nina Hart')).toBeVisible()
  expect(activity).toHaveTextContent('Mar 15, 2026, 12:30 AM')
  expect(within(move).getByText('Sam Okoye')).toBeVisible()
})

test("on a contact's page, entries name and link to their deal", () => {
  show(<Timeline entries={[MOVE, entry({ deal_id: 8, deal_name: 'Lab audit' })]} nameDeals />)
  expect(screen.getByRole('link', { name: 'Warehouse refit' })).toHaveAttribute('href', '/deals/7')
  expect(screen.getByRole('link', { name: 'Lab audit' })).toHaveAttribute('href', '/deals/8')
})

test("on the deal's own page they don't", () => {
  show(<Timeline entries={[MOVE]} />)
  expect(screen.queryByRole('link')).toBeNull()
})

test('follow-ups can be marked done and not done', async () => {
  const calls = fakeServer(() => ({ body: entry() }))
  show(
    <Timeline
      entries={[
        entry({ follow_up_date: '2020-01-01' }),
        entry({ id: 2, description: 'Sent it', follow_up_date: '2020-01-01', done: true }),
      ]}
    />,
  )
  expect(screen.getByText(/days overdue/)).toBeVisible()
  const [open, done] = screen.getAllByRole('checkbox')
  expect(open).not.toBeChecked()
  expect(done).toBeChecked()
  await userEvent.click(open)
  await userEvent.click(done)
  await waitFor(() => expect(calls).toHaveLength(2))
  expect(calls.map((call) => [call.address, call.body])).toEqual([
    ['/activities/1', { done: true }],
    ['/activities/2', { done: false }],
  ])
})

test('deleting names the kind and mentions its follow-up', async () => {
  show(<Timeline entries={[entry({ follow_up_date: '2026-03-20' })]} />)
  await userEvent.click(screen.getByRole('button', { name: 'Delete call' }))
  const question = screen.getByRole('alertdialog')
  expect(question).toHaveAccessibleName('Delete this call?')
  expect(question).toHaveTextContent('Its follow-up will be deleted too.')
})

test('an error from one delete does not show on the next', async () => {
  fakeServer(() => ({ status: 500, body: { message: 'Something went wrong.' } }))
  show(<Timeline entries={[entry(), entry({ id: 2, type: 'Note' })]} />)
  await userEvent.click(screen.getByRole('button', { name: 'Delete call' }))
  const question = screen.getByRole('alertdialog')
  await userEvent.click(within(question).getByRole('button', { name: 'Delete call' }))
  expect(await screen.findByRole('alert')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  await userEvent.click(screen.getByRole('button', { name: 'Delete note' }))
  expect(screen.getByRole('alertdialog')).toHaveAccessibleName('Delete this note?')
  expect(screen.queryByRole('alert')).toBeNull()
})

test('an empty timeline says what to do', () => {
  show(<Timeline entries={[]} />)
  expect(screen.getByText(/Nothing has happened yet/)).toBeVisible()
})
