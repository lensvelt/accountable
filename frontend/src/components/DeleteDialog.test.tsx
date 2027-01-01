import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import type { DealImpact } from '../api/types'
import { DeleteDeal } from '../pages/crm/deals/DeleteDeal'
import { contactWarning, dealWarning, organizationWarning } from '../pages/crm/shared/warnings'
import { deal, fakeServer, show } from '../test-utils'

const IMPACT: DealImpact = { activities: 6, open_follow_ups: 2, stage_changes: 3, won: null }

function open(remove: { status: number; body?: unknown } = { status: 204 }) {
  const onClose = vi.fn()
  const calls = fakeServer(({ method }) => (method === 'GET' ? { body: IMPACT } : remove))
  show(<DeleteDeal record={deal()} onClose={onClose} />)
  return { onClose, calls }
}

test('asks first, with Cancel selected', async () => {
  const { onClose, calls } = open()
  expect(screen.getByRole('alertdialog')).toHaveAccessibleName('Delete Warehouse refit?')
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
  expect(screen.getByRole('button', { name: 'Delete deal' })).toBeDisabled()
  expect(await screen.findByText(/Its 6 activities will be deleted/)).toBeVisible()
  await userEvent.keyboard('{Enter}')
  expect(onClose).toHaveBeenCalled()
  expect(calls.every((call) => call.method === 'GET')).toBe(true)
})

test('deletes only when told to', async () => {
  const { onClose, calls } = open()
  await screen.findByText(/Its 6 activities/)
  await userEvent.click(screen.getByRole('button', { name: 'Delete deal' }))
  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(calls.at(-1)).toMatchObject({ method: 'DELETE', address: '/deals/1' })
  expect(await screen.findByText('Deal deleted')).toBeVisible()
})

test('a failure is explained and the question stays', async () => {
  const { onClose } = open({ status: 500, body: { message: 'Something went wrong.' } })
  await screen.findByText(/Its 6 activities/)
  await userEvent.click(screen.getByRole('button', { name: 'Delete deal' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
  expect(onClose).not.toHaveBeenCalled()
})

test('organizations', () => {
  expect(organizationWarning({ contacts: 4, deals: 3 })).toEqual([
    'Its 4 contacts and 3 deals will be kept, with no organization.',
  ])
  expect(organizationWarning({ contacts: 1, deals: 0 })).toEqual([
    'Its 1 contact will be kept, with no organization.',
  ])
  expect(organizationWarning({ contacts: 0, deals: 0 })).toEqual(['Nothing is linked to it.'])
})

test('contacts', () => {
  expect(contactWarning({ deals: 2, activities: 5, open_follow_ups: 1 })).toEqual([
    'Their 2 deals will be kept, with no main contact.',
    '5 activities logged on this contact will be deleted, including 1 open follow-up.',
  ])
  expect(contactWarning({ deals: 0, activities: 1, open_follow_ups: 0 })).toEqual([
    '1 activity logged on this contact will be deleted.',
  ])
})

test('deals, with an extra line for a won one', () => {
  expect(dealWarning(IMPACT)).toEqual([
    'Its 6 activities will be deleted, including 2 open follow-ups, along with its stage history.',
  ])
  const won = { value: 48_000, close_date: '2026-03-02' }
  expect(dealWarning({ activities: 0, open_follow_ups: 0, stage_changes: 1, won })).toEqual([
    'Its stage history will be deleted.',
    'The $48,000 won in March 2026 will no longer count on the dashboard.',
  ])
})
