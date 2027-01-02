import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { signOut } from '../lib/signIn'
import { fakeServer, openPage, show } from '../test-utils'
import { UserMenu } from './UserMenu'

const DANA = { email: 'dana.reyes@example.com', name: 'Dana Reyes', initials: 'DR' }

beforeEach(() => {
  localStorage.clear()
  openPage()
})

async function open() {
  fakeServer(() => ({ body: DANA }))
  show(<UserMenu />)
  await userEvent.click(await screen.findByRole('button', { name: 'Menu for Dana Reyes' }))
}

const theme = (name: string) => screen.getByRole('menuitemradio', { name })
const mode = () => document.documentElement.dataset.mode

test('shows who is signed in', async () => {
  await open()
  expect(screen.getByText('Dana Reyes')).toBeVisible()
  expect(screen.getByText('dana.reyes@example.com')).toBeVisible()
  expect(screen.getByText('DR')).toBeInTheDocument()
})

test('choosing a theme marks it, changes the page and leaves the menu open', async () => {
  await open()
  expect(theme('Light')).toBeChecked()
  for (const [name, expected] of [
    ['Dark', 'dark'],
    ['Light', 'light'],
  ]) {
    await userEvent.click(theme(name))
    expect(theme(name)).toBeChecked()
    expect(mode()).toBe(expected)
  }
  await userEvent.click(theme('System'))
  expect(theme('System')).toBeChecked()
  expect(theme('Light')).not.toBeChecked()

  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('menu')).toBeNull()
})

test('signs out', async () => {
  await open()
  await userEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }))
  expect(signOut).toHaveBeenCalledOnce()
})

test('can still sign out when the name could not be loaded', async () => {
  fakeServer(() => ({ status: 500, body: { message: 'Something went wrong.' } }))
  show(<UserMenu />)
  await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
  expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeVisible()
})
