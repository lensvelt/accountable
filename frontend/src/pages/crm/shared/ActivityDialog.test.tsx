import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Entry } from '../../../api/types'
import { entry, fakeServer, show } from '../../../test-utils'
import { ActivityDialog } from './ActivityDialog'

// Times are South African, wherever the computer is.
beforeEach(() => void vi.stubEnv('TZ', 'America/Los_Angeles'))
afterEach(() => vi.unstubAllEnvs())

const CALL = entry({
  id: 5,
  type: 'Call',
  description: 'Talked it through',
  happened_at: '2026-03-14T07:40:00.000Z',
  follow_up_date: '2026-03-20',
})

function open(activity: Entry = CALL, reply: { status?: number; body?: unknown } = { body: CALL }) {
  const onClose = vi.fn()
  const calls = fakeServer(() => reply)
  show(<ActivityDialog activity={activity} onClose={onClose} />)
  return { onClose, calls }
}

const description = () => screen.getByLabelText(/^What happened/)
const happened = () => screen.getByLabelText(/^When it happened/)
const followUp = () => screen.getByLabelText('Follow up on')
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save activity' }))

test('starts with the activity as it is, in South African time', () => {
  open()
  expect(screen.getByRole('dialog')).toHaveAccessibleName('Edit call')
  expect(screen.getByRole('radio', { name: 'Call' })).toBeChecked()
  expect(description()).toHaveValue('Talked it through')
  expect(happened()).toHaveValue('2026-03-14T09:40')
  expect(followUp()).toHaveValue('2026-03-20')
})

test('with no follow-up, its date is blank', () => {
  open(entry({ type: 'Note' }))
  expect(screen.getByRole('dialog')).toHaveAccessibleName('Edit note')
  expect(followUp()).toHaveValue('')
})

test('sends only what changed, then closes and says so', async () => {
  const { onClose, calls } = open()
  await userEvent.click(screen.getByRole('radio', { name: 'Email' }))
  await userEvent.clear(description())
  await userEvent.type(description(), 'Wrote instead')
  await save()
  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(calls).toEqual([
    {
      method: 'PATCH',
      address: '/activities/5',
      body: { type: 'Email', description: 'Wrote instead' },
    },
  ])
  expect(await screen.findByText('Activity saved')).toBeVisible()
})

test.each([
  [
    'a new time is sent as an exact moment',
    happened,
    '2026-03-14T08:15',
    { happened_at: '2026-03-14T06:15:00.000Z' },
  ],
  ['an emptied time goes to the server, which asks for one', happened, '', { happened_at: '' }],
  ['a new follow-up date is sent', followUp, '2026-04-01', { follow_up_date: '2026-04-01' }],
  ['an emptied follow-up date removes it', followUp, '', { follow_up_date: null }],
] as const)('%s', async (_, box, typed, sent) => {
  const { calls } = open()
  fireEvent.change(box(), { target: { value: typed } })
  await save()
  await waitFor(() => expect(calls).toHaveLength(1))
  expect(calls[0].body).toEqual(sent)
})

test('a refused save explains beside the field and keeps what was typed', async () => {
  const { onClose } = open(CALL, {
    status: 422,
    body: {
      message: 'Some details need correcting.',
      errors: { happened_at: "Choose a time that isn't in the future." },
    },
  })
  await userEvent.type(description(), ' again')
  await save()
  await waitFor(() => expect(happened()).toBeInvalid())
  expect(happened()).toHaveAccessibleDescription("Choose a time that isn't in the future.")
  expect(happened()).toHaveFocus()
  expect(description()).toHaveValue('Talked it through again')
  expect(onClose).not.toHaveBeenCalled()
})

test('closing with unsaved changes asks first', async () => {
  const { onClose, calls } = open()
  await userEvent.type(description(), '!')
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.getByRole('alertdialog')).toHaveAccessibleName('Close without saving?')
  expect(onClose).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Discard changes' }))
  expect(onClose).toHaveBeenCalled()
  expect(calls).toEqual([])
})
