import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { signIn } from '../lib/signIn'
import { SignInPage } from './SignInPage'

const email = () => screen.getByLabelText('Email')
const password = () => screen.getByLabelText('Password')
const button = () => screen.getByRole('button', { name: 'Sign in' })

beforeEach(() => vi.mocked(signIn).mockReset().mockResolvedValue(null))

async function fill() {
  await userEvent.type(email(), 'nina@example.com')
  await userEvent.type(password(), 'secret')
}

test('starts in the email box, and a password manager can fill in both', () => {
  render(<SignInPage />)
  expect(email()).toHaveFocus()
  expect(email()).toHaveAttribute('autocomplete', 'username')
  expect(password()).toHaveAttribute('autocomplete', 'current-password')
  expect(password()).toHaveAttribute('type', 'password')
  expect(screen.queryByRole('alert')).toBeNull()
  expect(document.title).toBe('Sign in - Accountable')
})

test('an empty box is explained beside it', async () => {
  render(<SignInPage />)
  await userEvent.click(button())
  expect(email()).toHaveAccessibleDescription('Enter your email.')
  expect(password()).toHaveAccessibleDescription('Enter your password.')
  expect(email()).toHaveFocus()

  await userEvent.type(email(), 'nina@example.com{Enter}')
  expect(email()).toHaveAccessibleDescription('')
  expect(password()).toHaveFocus()
  expect(signIn).not.toHaveBeenCalled()
})

test('Enter signs in, and the button is off until there is an answer', async () => {
  let finish: (problem: string | null) => void = () => {}
  vi.mocked(signIn).mockReturnValue(new Promise((resolve) => (finish = resolve)))
  render(<SignInPage />)
  await fill()
  await userEvent.keyboard('{Enter}')
  expect(button()).toBeDisabled()
  await userEvent.keyboard('{Enter}')
  expect(signIn).toHaveBeenCalledExactlyOnceWith('nina@example.com', 'secret')
  finish(null)
  await waitFor(() => expect(button()).toBeEnabled())
})

test('a failure is explained, and the email is kept', async () => {
  const problem = "That email and password don't match an account."
  vi.mocked(signIn).mockResolvedValue(problem)
  render(<SignInPage />)
  await fill()
  await userEvent.click(button())
  expect(await screen.findByRole('alert')).toHaveTextContent(problem)
  expect(email()).toHaveValue('nina@example.com')
  expect(button()).toBeEnabled()
})

test('a sign-in that ended by itself is explained', () => {
  render(<SignInPage ended />)
  expect(screen.getByRole('alert')).toHaveTextContent(
    'You have been signed out. Sign in again to carry on.',
  )
})
