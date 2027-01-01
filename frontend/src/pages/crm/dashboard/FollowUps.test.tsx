import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { entry, fakeServer, show } from '../../../test-utils'
import { FollowUps } from './FollowUps'

test('a failure is reported even when another is marked done straight after', async () => {
  let fail = () => {}
  fakeServer(({ address }) =>
    address === '/activities/1'
      ? new Promise((resolve) => {
          fail = () => resolve({ status: 500, body: { message: 'Something went wrong.' } })
        })
      : { body: entry({ id: 2, done: true }) },
  )
  const entries = [
    entry({ follow_up_date: '2026-03-14', description: 'Send the quote' }),
    entry({ id: 2, follow_up_date: '2026-03-15', description: 'Call back' }),
  ]
  show(<FollowUps entries={entries} today="2026-03-15" />)
  expect(screen.getByText('1 day overdue')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Mark done: Send the quote' }))
  await userEvent.click(screen.getByRole('button', { name: 'Mark done: Call back' }))
  expect(await screen.findByText('Follow-up done')).toBeVisible()
  fail()
  expect(await screen.findByText(/“Send the quote” wasn't marked done/)).toBeVisible()
})
