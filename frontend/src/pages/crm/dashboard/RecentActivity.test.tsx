import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { entry, show } from '../../../test-utils'
import { RecentActivity } from './RecentActivity'

/** A moment on this computer's clock, as the server sends it. */
const at = (...moment: [number, number, number, number, number]) =>
  new Date(...moment).toISOString()

test('each entry links to its deal or contact, and says when it happened', () => {
  const entries = [
    entry({ description: 'Left a message', happened_at: at(2026, 2, 14, 9, 40) }),
    entry({
      type: 'stage_change',
      description: 'Moved from New to Qualified',
      happened_at: at(2026, 2, 13, 16, 0),
      contact_id: null,
      contact_name: null,
      deal_id: 7,
      deal_name: 'Warehouse refit',
    }),
    entry({ id: 2, description: 'Sent the brochure', happened_at: at(2025, 11, 30, 12, 0) }),
  ]
  show(<RecentActivity entries={entries} today="2026-03-14" />)

  const [today, yesterday, lastYear] = screen.getAllByRole('listitem')
  expect(today).toHaveTextContent('Left a message')
  expect(today).toHaveTextContent(/9:40 AM$/)
  expect(yesterday).toHaveTextContent('Moved from New to Qualified')
  expect(yesterday).toHaveTextContent(/Mar 13$/)
  expect(lastYear).toHaveTextContent(/Dec 30, 2025$/)

  expect(screen.getByRole('link', { name: 'Warehouse refit' })).toHaveAttribute('href', '/deals/7')
  for (const link of screen.getAllByRole('link', { name: 'Dana Reyes' }))
    expect(link).toHaveAttribute('href', '/contacts/1')
})

test('with nothing logged yet, it says what belongs there', () => {
  show(<RecentActivity entries={[]} today="2026-03-14" />)
  expect(
    screen.getByText('Nothing yet. Notes, calls and emails show here once they are logged.'),
  ).toBeVisible()
})
