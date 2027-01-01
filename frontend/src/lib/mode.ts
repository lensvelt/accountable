export type Mode = 'light' | 'dark'

/** `index.html` reads the same name, before any of this code has loaded. */
const STORED_AS = 'accountable-mode'

const root = document.documentElement

/** The mode the page is in. `index.html` sets it from the stored choice as the page opens. */
export const currentMode = (): Mode => (root.dataset.mode === 'dark' ? 'dark' : 'light')

/** Changes to the other mode, remembers it, and returns it. */
export function switchMode(): Mode {
  const mode = currentMode() === 'dark' ? 'light' : 'dark'
  root.dataset.mode = mode
  try {
    localStorage.setItem(STORED_AS, mode)
  } catch {
    // The browser won't store it, so the choice lasts until the page is reloaded.
  }
  return mode
}
