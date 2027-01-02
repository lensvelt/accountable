import { act, renderHook } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { openPage, setDevice } from '../test-utils'
import { chooseTheme, currentTheme, THEMES, useTheme } from './mode'

const mode = () => document.documentElement.dataset.mode ?? 'light'

beforeEach(() => {
  localStorage.clear()
  setDevice('light')
})

test('starts light with nothing stored, or with something unknown, whatever the device', () => {
  setDevice('dark')
  openPage()
  expect([currentTheme(), mode()]).toEqual(['light', 'light'])

  localStorage.setItem('accountable-mode', 'sepia')
  openPage()
  expect([currentTheme(), mode()]).toEqual(['light', 'light'])
})

test('a choice changes the page, and is remembered when it next opens', () => {
  openPage()
  for (const theme of THEMES) {
    chooseTheme(theme)
    const expected = [theme, theme === 'dark' ? 'dark' : 'light']
    expect([currentTheme(), mode()]).toEqual(expected)
    openPage()
    expect([currentTheme(), mode()]).toEqual(expected)
  }
})

test('dark mode chosen before there were three themes is kept', () => {
  localStorage.setItem('accountable-mode', 'dark')
  openPage()
  expect([currentTheme(), mode()]).toEqual(['dark', 'dark'])
})

test('System follows the device, when the page opens and while it is open', () => {
  setDevice('dark')
  openPage()
  chooseTheme('system')
  expect(mode()).toBe('dark')
  openPage()
  expect([currentTheme(), mode()]).toEqual(['system', 'dark'])
  setDevice('light')
  expect(mode()).toBe('light')
  setDevice('dark')
  expect(mode()).toBe('dark')
})

test('the other themes ignore the device', () => {
  openPage()
  chooseTheme('light')
  setDevice('dark')
  expect(mode()).toBe('light')
  chooseTheme('dark')
  setDevice('light')
  expect(mode()).toBe('dark')
})

test('the screen is told of a change', () => {
  openPage()
  const { result } = renderHook(useTheme)
  expect(result.current).toBe('light')
  act(() => chooseTheme('system'))
  expect(result.current).toBe('system')
})

test('choosing still works when the browser refuses to store it', () => {
  openPage()
  const refuse = () => {
    throw new DOMException('Blocked', 'SecurityError')
  }
  vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse })
  chooseTheme('dark')
  expect([currentTheme(), mode()]).toEqual(['dark', 'dark'])
  openPage()
  expect([currentTheme(), mode()]).toEqual(['light', 'light'])
})
