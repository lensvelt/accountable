import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { openPage } from '../test-utils'
import { ModeToggle } from './ModeToggle'

beforeEach(() => {
  localStorage.clear()
  openPage()
})

const button = () => screen.getByRole('button')

test('says which mode it switches to, and switches with a click', async () => {
  render(<ModeToggle />)
  expect(button()).toHaveAccessibleName('Switch to dark mode')
  expect(button()).toHaveAttribute('title', 'Switch to dark mode')
  await userEvent.click(button())
  expect(button()).toHaveAccessibleName('Switch to light mode')
  expect(document.documentElement.dataset.mode).toBe('dark')
})

test('works from the keyboard, and keeps focus', async () => {
  render(<ModeToggle />)
  await userEvent.tab()
  await userEvent.keyboard('{Enter}')
  expect(button()).toHaveAccessibleName('Switch to light mode')
  expect(button()).toHaveFocus()
  await userEvent.keyboard(' ')
  expect(button()).toHaveAccessibleName('Switch to dark mode')
  expect(button()).toHaveFocus()
})

test('opens with the right name when dark mode is already on', () => {
  localStorage.setItem('accountable-mode', 'dark')
  openPage()
  render(<ModeToggle />)
  expect(button()).toHaveAccessibleName('Switch to light mode')
})
