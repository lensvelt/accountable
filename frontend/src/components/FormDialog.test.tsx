import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { ContactForm } from '../pages/crm/contacts/ContactForm'
import { contact, fakeServer, show, type Call } from '../test-utils'

const existing = contact({ email: 'dana@example.com', job_title: 'Director' })

function open(answer: (call: Call) => { status?: number; body?: unknown }, adding = false) {
  const onClose = vi.fn()
  const calls = fakeServer((call) => (call.method === 'GET' ? { body: [] } : answer(call)))
  const view = show(<ContactForm contact={adding ? undefined : existing} onClose={onClose} />)
  const saves = () => calls.filter((call) => call.method !== 'GET')
  return { ...view, onClose, saves }
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Save contact' }))

test('starts in the first field, and Enter saves only what changed', async () => {
  const { onClose, saves } = open(() => ({ body: existing }))
  const name = screen.getByLabelText(/^Name/)
  expect(name).toHaveFocus()
  await userEvent.clear(name)
  await userEvent.type(name, 'Dana Cole{Enter}')
  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(saves()).toEqual([
    { method: 'PATCH', address: '/contacts/1', body: { name: 'Dana Cole' } },
  ])
  expect(await screen.findByText('Contact saved')).toBeVisible()
})

test('adding sends every field', async () => {
  const { saves } = open(() => ({ status: 201, body: existing }), true)
  await userEvent.type(screen.getByLabelText(/^Name/), 'Tom')
  await save()
  expect(saves()[0].body).toMatchObject({ name: 'Tom', status: 'Lead', organization_id: null })
})

test('messages appear beside their fields, and typing is kept', async () => {
  const { onClose } = open(() => ({
    status: 422,
    body: {
      message: 'Some details need correcting.',
      errors: { name: "Enter the contact's name.", email: 'Enter an email address.' },
    },
  }))
  await userEvent.clear(screen.getByLabelText(/^Name/))
  await userEvent.type(screen.getByLabelText('Email'), '!')
  await save()

  const name = screen.getByLabelText(/^Name/)
  await waitFor(() => expect(name).toBeInvalid())
  expect(name).toHaveAccessibleDescription("Enter the contact's name.")
  expect(name).toHaveFocus()
  expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Enter an email address.')
  expect(screen.getByLabelText('Email')).toHaveValue('dana@example.com!')
  expect(onClose).not.toHaveBeenCalled()

  await userEvent.type(name, 'D')
  expect(name).toBeValid()
  expect(screen.getByLabelText('Email')).toBeInvalid()
  expect(name).toHaveFocus()
})

test('a failed save says so in plain words and never shows as saved', async () => {
  const { onClose } = open(() => ({ status: 500, body: { message: 'Something went wrong.' } }))
  await userEvent.type(screen.getByLabelText(/^Name/), ' Cole')
  await save()
  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
  expect(screen.getByLabelText(/^Name/)).toHaveValue('Dana Reyes Cole')
  expect(screen.queryByText('Contact saved')).toBeNull()
  expect(onClose).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: 'Save contact' })).toBeEnabled()
})

test('a server that has stopped is explained', async () => {
  open(() => {
    throw new TypeError('Failed to fetch')
  })
  await userEvent.type(screen.getByLabelText(/^Name/), '!')
  await save()
  expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach Accountable.")
})

test('closing asks only if something would be lost', async () => {
  const { onClose } = open(() => ({ body: existing }))
  await userEvent.type(screen.getByLabelText(/^Name/), '!')
  await userEvent.keyboard('{Escape}')
  expect(screen.getByRole('alertdialog')).toHaveAccessibleName('Close without saving?')
  expect(screen.getByRole('button', { name: 'Keep editing' })).toHaveFocus()
  await userEvent.click(screen.getByRole('button', { name: 'Keep editing' }))
  expect(screen.getByLabelText(/^Name/)).toHaveValue('Dana Reyes!')
  expect(onClose).not.toHaveBeenCalled()

  await userEvent.type(screen.getByLabelText(/^Name/), '{Backspace}')
  await userEvent.keyboard('{Escape}')
  expect(onClose).toHaveBeenCalledOnce()
})

test('going Back with unsaved changes asks too', async () => {
  const { router, onClose } = open(() => ({ body: existing }))
  await userEvent.type(screen.getByLabelText(/^Name/), '!')
  void router.navigate('/elsewhere')
  await userEvent.click(await screen.findByRole('button', { name: 'Discard changes' }))
  expect(onClose).toHaveBeenCalled()
  await waitFor(() => expect(router.state.location.pathname).toBe('/elsewhere'))
})
