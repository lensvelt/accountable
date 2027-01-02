import { execFileSync } from 'node:child_process'
import { expect, test as base, type APIRequestContext, type Page } from '@playwright/test'
import { testEnv } from '../playwright.config'
import people from '../stand-in/people.json' with { type: 'json' }

const LOCAL = new Set(['localhost', '127.0.0.1'])

export const [NINA, SAM] = people.emails
export const PASSWORD = people.password

/** Signs in through the real screen, at whichever address is open. */
export async function signIn(page: Page, email = NINA, password = PASSWORD) {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

/** Opens the menu of whoever is signed in. */
export const openMenu = (page: Page) => page.getByRole('button', { name: /^Menu for / }).click()

export async function signOut(page: Page) {
  await openMenu(page)
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
}

type SavedSignIn = { cookies: []; origins: { origin: string; localStorage: Item[] }[] }
type Item = { name: string; value: string }

/** What a browser holds when nobody has signed in. */
export const NOBODY: SavedSignIn = { cookies: [], origins: [] }

type Options = {
  /** The server, asked directly as the person who is signed in. */
  server: APIRequestContext
  /** The console error that a test causes on purpose. Any other still fails it. */
  expectedError: RegExp | null
  cleanRun: void
}

/** Every test fails on a console error or warning, or a request to anywhere but this computer. */
export const test = base.extend<Options, { savedSignIn: SavedSignIn }>({
  // Once for each file, because a browser stays signed in.
  savedSignIn: [
    async ({ browser }, use) => {
      const page = await browser.newPage({
        baseURL: `http://localhost:${testEnv.ACCOUNTABLE_WEB_PORT}`,
      })
      await page.goto('/')
      await signIn(page)
      await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
      const saved = await page.context().storageState()
      await page.close()
      await use(saved as SavedSignIn)
    },
    { scope: 'worker' },
  ],
  storageState: ({ savedSignIn }, use) => use(savedSignIn),
  server: async ({ playwright, savedSignIn, baseURL }, use) => {
    const token = tokenIn(savedSignIn)
    const server = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Authorization: `Bearer ${token}` },
    })
    await use(server)
    await server.dispose()
  },
  expectedError: [null, { option: true }],
  cleanRun: [
    async ({ page, expectedError }, use) => {
      const problems: string[] = []
      page.on('console', (message) => {
        const expected = expectedError?.test(message.text())
        if (['error', 'warning'].includes(message.type()) && !expected) {
          problems.push(`Console ${message.type()}: ${message.text()}`)
        }
      })
      page.on('pageerror', (error) => problems.push(`Page error: ${error.message}`))
      page.on('request', (request) => {
        const { protocol, hostname } = new URL(request.url())
        if (/^(http|ws)s?:$/.test(protocol) && !LOCAL.has(hostname)) {
          problems.push(`Outside request: ${request.url()}`)
        }
      })
      await use()
      expect(problems).toEqual([])
    },
    { auto: true },
  ],
})

function tokenIn({ origins }: SavedSignIn): string {
  const items = origins.flatMap(({ localStorage }) => localStorage)
  const session = items.find(({ name }) => name === 'accountable-sign-in')!
  return JSON.parse(session.value).access_token
}

/** Puts the sample data back before the file's first test, with the real reset command. */
export const startFresh = () => test.beforeAll(resetData)

export function resetData() {
  execFileSync('node', ['scripts/seed.mjs'], { env: { ...process.env, ...testEnv } })
}

/** Makes every page this test opens start in dark mode, as if it had been chosen earlier. */
export const openInDarkMode = (page: Page) =>
  page.addInitScript(() => localStorage.setItem('accountable-mode', 'dark'))

/** What Chrome reports when the server turns down a form. */
export const REFUSED = /status of 422/
export const NOT_FOUND = /status of 404/

/** A plain date some days from today in South Africa, as the app's date boxes hold it. */
export function daysFromNow(days: number): string {
  const hoursAhead = 2 + days * 24
  return new Date(Date.now() + hoursAhead * 3_600_000).toISOString().slice(0, 10)
}

export async function pick(page: Page, label: string, name: string) {
  await page.getByRole('dialog').getByRole('combobox', { name: label }).click()
  await page.keyboard.type(name)
  await page.getByRole('option', { name }).first().click()
}

/** How many records the table says it is showing. */
export const count = (page: Page) => page.getByRole('main').getByRole('status')

/** The names in a table's first column, from top to bottom. */
export const firstColumn = (page: Page) => page.locator('tbody tr td:first-child')

export { expect }
