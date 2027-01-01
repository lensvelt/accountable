import { execFileSync } from 'node:child_process'
import { expect, test as base, type Page } from '@playwright/test'
import { testEnv } from '../playwright.config'

const LOCAL = new Set(['localhost', '127.0.0.1'])

type Options = {
  /** The console error that a test causes on purpose. Any other still fails it. */
  expectedError: RegExp | null
  cleanRun: void
}

/** Every test fails on a console error or warning, or a request to anywhere but this computer. */
export const test = base.extend<Options>({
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

/** Puts the sample data back before the file's first test, with the real reset command. */
export const startFresh = () => test.beforeAll(resetData)

export function resetData() {
  execFileSync('uv', ['run', '--no-sync', 'python', '-m', 'backend.seed'], {
    env: { ...process.env, ...testEnv },
  })
}

/** Makes every page this test opens start in dark mode, as if it had been chosen earlier. */
export const openInDarkMode = (page: Page) =>
  page.addInitScript(() => localStorage.setItem('accountable-mode', 'dark'))

/** What Chrome reports when the server turns down a form. */
export const REFUSED = /status of 422/
export const NOT_FOUND = /status of 404/

/** A plain date some days from today, as the app's date boxes hold it. */
export function daysFromNow(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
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
