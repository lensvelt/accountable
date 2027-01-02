import type { Page } from '@playwright/test'
import { expect, startFresh, test } from './fixtures'

startFresh()

const box = (page: Page) => page.getByRole('combobox', { name: /^Find an organization/ })
const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name })

const RECORDS = [
  {
    kind: 'organization',
    typed: 'DEN FREI',
    name: 'Halden Freight',
    address: /\/organizations\/\d+$/,
  },
  { kind: 'contact', typed: 'ina par', name: 'Mina Park', address: /\/contacts\/\d+$/ },
  { kind: 'deal', typed: 'support CON', name: 'Annual support contract', address: /\/deals\/\d+$/ },
]

for (const { kind, typed, name, address } of RECORDS) {
  test(`finds and opens one ${kind}, by mouse and by keyboard`, async ({ page }) => {
    await page.goto('/')
    await box(page).pressSequentially(typed)
    await page.getByRole('option', { name }).click()
    await expect(title(page, name)).toBeVisible()
    await expect(page).toHaveURL(address)
    await expect(box(page)).toHaveValue('')
    await expect(page.getByRole('option')).toHaveCount(0)

    await page.goto('/pipeline')
    await box(page).focus()
    await page.keyboard.type(typed)
    await expect(page.getByRole('option', { name })).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Enter')
    await expect(title(page, name)).toBeVisible()
    await expect(page).toHaveURL(address)
  })
}

test('the arrows, Escape, a click elsewhere and nothing found', async ({ page }) => {
  await page.goto('/organizations')
  await box(page).fill('a')
  const options = page.getByRole('option')
  await expect(options.first()).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText(/^\d+ more contacts$/)).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Escape')
  await expect(options).toHaveCount(0)
  await expect(box(page)).toHaveValue('a')

  await box(page).click()
  await expect(options.first()).toBeVisible()
  // The list covers the title, so this clicks the name above the menu.
  await page.getByText('Accountable', { exact: true }).click()
  await expect(options).toHaveCount(0)

  await box(page).fill('no such name')
  await expect(page.getByRole('dialog')).toHaveText('Nothing found for "no such name"')
})
