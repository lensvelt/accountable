import { useSyncExternalStore } from 'react'

export const THEMES = ['light', 'dark', 'system'] as const
export type Theme = (typeof THEMES)[number]

/** `index.html` reads the same name, before any of this code has loaded. */
const STORED_AS = 'accountable-mode'

const root = document.documentElement
const device = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

/** What was chosen. `index.html` works it out as the page opens. */
export const currentTheme = (): Theme =>
  THEMES.find((theme) => theme === root.dataset.theme) ?? 'light'

/** Changes the theme at once, and remembers it. */
export function chooseTheme(theme: Theme) {
  root.dataset.theme = theme
  applyMode()
  listeners.forEach((tell) => tell())
  try {
    localStorage.setItem(STORED_AS, theme)
  } catch {
    // The browser won't store it, so the choice lasts until the page is reloaded.
  }
}

/** The colors in `theme.css` are for one mode or the other, so System has to become one of them. */
function applyMode() {
  const theme = currentTheme()
  const isDark = theme === 'dark' || (theme === 'system' && device.matches)
  root.dataset.mode = isDark ? 'dark' : 'light'
}

device.addEventListener('change', applyMode)

export const useTheme = () =>
  useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, currentTheme)
