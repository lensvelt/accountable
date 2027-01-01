import { beforeEach, expect, test, vi } from 'vitest'
import { currentMode, switchMode } from './mode'
import { openPage } from '../test-utils'

beforeEach(() => localStorage.clear())

test('starts light with nothing stored, or with something unknown stored', () => {
  openPage()
  expect(currentMode()).toBe('light')

  localStorage.setItem('accountable-mode', 'sepia')
  openPage()
  expect(currentMode()).toBe('light')
})

test('switching changes the page, and is remembered when it next opens', () => {
  openPage()
  for (const mode of ['dark', 'light']) {
    expect(switchMode()).toBe(mode)
    expect(document.documentElement.dataset.mode).toBe(mode)
    openPage()
    expect(currentMode()).toBe(mode)
  }
})

test('switching still works when the browser refuses to store it', () => {
  openPage()
  const refuse = () => {
    throw new DOMException('Blocked', 'SecurityError')
  }
  vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse })
  expect(switchMode()).toBe('dark')
  expect(currentMode()).toBe('dark')
  expect(switchMode()).toBe('light')

  switchMode()
  openPage()
  expect(currentMode()).toBe('light')
})
