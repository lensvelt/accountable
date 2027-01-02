import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

/** Everyone is signed in, unless a test says otherwise. */
vi.mock('./lib/signIn', () => ({
  useSignIn: vi.fn(() => SIGNED_IN),
  signIn: vi.fn(async () => null),
  signOut: vi.fn(async () => {}),
  currentToken: vi.fn(async () => 'token'),
  renewToken: vi.fn(async () => null),
  endSignIn: vi.fn(async () => {}),
}))
const SIGNED_IN = { state: 'in', email: 'nina.hart@example.com' }

// Parts of a browser that jsdom leaves out, and the libraries expect.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
/** Stands in for the device's own light or dark setting. Tests change it with `setDevice`. */
const device = Object.assign(new EventTarget(), { matches: false })
window.matchMedia = () => device as MediaQueryList
Element.prototype.scrollIntoView ??= () => {}
Element.prototype.hasPointerCapture ??= () => false

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
