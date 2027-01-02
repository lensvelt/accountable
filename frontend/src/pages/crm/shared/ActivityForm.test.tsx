import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { entry, fakeServer, show } from '../../../test-utils'
import { ActivityForm } from './ActivityForm'

// Times are South African, wherever the computer is.
beforeEach(() => void vi.stubEnv('TZ', 'America/Los_Angeles'))
afterEach(() => vi.unstubAllEnvs())

const time = () => screen.getByLabelText<HTMLInputElement>('When it happened')
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save note' }))

test('a time that is part-way through being typed is left alone', async () => {
  const calls = fakeServer(() => ({ body: entry() }))
  show(<ActivityForm owner={{ contact_id: 1 }} />)
  expect(time().value).not.toBe('')
  // What Chrome reports after the first 0 of a month or day.
  fireEvent.change(time(), { target: { value: '' } })
  expect(time()).toHaveValue('')
  fireEvent.change(time(), { target: { value: '2025-11-05T09:30' } })
  expect(time()).toHaveValue('2025-11-05T09:30')
  await userEvent.type(screen.getByLabelText('What happened'), 'Called')
  await save()
  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0].body).toMatchObject({ happened_at: '2025-11-05T07:30:00.000Z' })
})

test('an untouched time is left to the server, and an emptied one is never saved as now', async () => {
  const calls = fakeServer(() => ({ body: entry() }))
  show(<ActivityForm owner={{ contact_id: 1 }} />)
  await userEvent.type(screen.getByLabelText('What happened'), 'Called')
  await save()
  await waitFor(() => expect(screen.getByLabelText('What happened')).toHaveValue(''))
  expect(calls[0].body).not.toHaveProperty('happened_at')

  await userEvent.type(screen.getByLabelText('What happened'), 'Called again')
  fireEvent.change(time(), { target: { value: '' } })
  await save()
  await waitFor(() => expect(calls).toHaveLength(2))
  expect(calls[1].body).toMatchObject({ happened_at: '' })
})

test('a message goes once its own field is changed', async () => {
  const errors = { description: 'Describe what happened.', follow_up_date: 'Enter a valid date.' }
  fakeServer(() => ({ status: 422, body: { message: 'Some details need correcting.', errors } }))
  show(<ActivityForm owner={{ contact_id: 1 }} />)
  await save()
  expect(await screen.findByText('Describe what happened.')).toBeVisible()
  await userEvent.type(screen.getByLabelText('What happened'), 'C')
  expect(screen.queryByText('Describe what happened.')).toBeNull()
  expect(screen.getByText('Enter a valid date.')).toBeVisible()
  expect(screen.queryByRole('alert')).toBeNull()
})

test('the time box starts at the time in South Africa, and allows no later day', () => {
  vi.useFakeTimers({ now: new Date('2026-03-14T22:15:00Z') })
  show(<ActivityForm owner={{ contact_id: 1 }} />)
  expect(time()).toHaveValue('2026-03-15T00:15')
  expect(time()).toHaveAttribute('max', '2026-03-15T23:59')
})
