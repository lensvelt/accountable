import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { fakeServer, show } from '../test-utils'
import { TopBar } from './TopBar'

test('holds the search box and the user menu', async () => {
  fakeServer(() => ({ body: { email: 'dana@example.com', name: 'Dana', initials: 'D' } }))
  show(<TopBar />)
  expect(screen.getByRole('combobox', { name: /^Find an/ })).toBeVisible()
  expect(await screen.findByRole('button', { name: 'Menu for Dana' })).toHaveTextContent('D')
})
