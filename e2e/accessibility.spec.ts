import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import {
  expect,
  NOBODY,
  NOT_FOUND,
  openInDarkMode,
  openMenu,
  REFUSED,
  startFresh,
  test,
} from './fixtures'

startFresh()

async function check(page: Page) {
  // Half-faded text would be measured as too pale, so wait for movement to finish.
  await page.waitForFunction(() =>
    document.getAnimations().every(({ playState }) => playState !== 'running'),
  )
  const { violations } = await new AxeBuilder({ page }).analyze()
  const found = violations.map(({ id, help, nodes }) => ({
    id,
    help,
    where: nodes.slice(0, 3).map(({ html }) => html.slice(0, 200)),
  }))
  expect(found).toEqual([])
}

const PAGES = ['/', '/organizations', '/contacts', '/deals', '/pipeline', '/nowhere']

for (const mode of ['light', 'dark']) {
  test.describe(`in ${mode} mode`, () => {
    test.beforeEach(async ({ page }) => {
      if (mode === 'dark') await openInDarkMode(page)
    })

    for (const address of PAGES) {
      test(`the page at ${address}`, async ({ page }) => {
        await page.goto(address)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await page.waitForLoadState('networkidle')
        await check(page)
      })
    }

    test.describe('signed out', () => {
      test.use({ storageState: NOBODY })

      test('the sign-in screen, with and without a mistake', async ({ page }) => {
        await page.goto('/')
        await expect(page.getByLabel('Email')).toBeFocused()
        await check(page)
        await page.keyboard.press('Enter')
        await expect(page.getByText('Enter your email.')).toBeVisible()
        await check(page)
      })
    })

    for (const [section, name] of [
      ['organizations', 'Halden Freight'],
      ['contacts', 'Mina Park'],
      ['deals', 'Annual support contract'],
    ]) {
      test(`a record's page and dialogs in ${section}`, async ({ page }) => {
        await page.goto(`/${section}?q=${name}`)
        await page.getByRole('link', { name }).click()
        await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
        await page.waitForLoadState('networkidle')
        await check(page)

        await page.getByRole('button', { name: 'Edit', exact: true }).click()
        const form = page.getByRole('dialog')
        await expect(form).toBeVisible()
        await check(page)
        await form.getByLabel('Name').fill('Changed')
        await page.keyboard.press('Escape')
        await expect(page.getByRole('alertdialog')).toBeVisible()
        await check(page)
        await page.getByRole('button', { name: 'Discard changes' }).click()

        await page.getByRole('button', { name: 'Delete', exact: true }).click()
        await expect(page.getByRole('alertdialog')).toBeVisible()
        await page.waitForLoadState('networkidle')
        await check(page)
      })
    }

    test('searching with no result, and an open picker', async ({ page }) => {
      await page.goto('/deals?q=nothing+like+this')
      await expect(page.getByText('No deals match.')).toBeVisible()
      await check(page)
      await page.getByRole('button', { name: 'Add deal' }).click()
      await page.getByRole('combobox', { name: 'Organization' }).click()
      await expect(page.getByRole('option').first()).toBeVisible()
      await check(page)
    })

    test('the search list, with results and with none', async ({ page }) => {
      await page.goto('/')
      const box = page.getByRole('combobox', { name: /^Find an organization/ })
      await box.fill('a')
      await expect(page.getByRole('option').first()).toBeVisible()
      await page.waitForLoadState('networkidle')
      await check(page)
      await box.fill('no such name')
      await expect(page.getByRole('dialog')).toContainText('Nothing found')
      await check(page)
    })

    test('the user menu', async ({ page }) => {
      await page.goto('/')
      await openMenu(page)
      await expect(page.getByRole('menuitemradio', { checked: true })).toBeVisible()
      await page.waitForLoadState('networkidle')
      await check(page)
    })

    test('editing and deleting an activity', async ({ page }) => {
      await page.goto('/deals?q=Annual')
      await page.getByRole('link', { name: 'Annual support contract' }).click()
      await page
        .getByRole('button', { name: /^Edit (note|call|email)/ })
        .first()
        .click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await check(page)
      await page.keyboard.press('Escape')
      await page
        .getByRole('button', { name: /^Delete (note|call|email)/ })
        .first()
        .click()
      await expect(page.getByRole('alertdialog')).toBeVisible()
      await check(page)
    })

    test.describe('with a mistake', () => {
      test.use({ expectedError: REFUSED })

      test('a form that needs correcting', async ({ page }) => {
        await page.goto('/contacts')
        await page.getByRole('button', { name: 'Add contact' }).click()
        await page.keyboard.press('Enter')
        await expect(page.getByText("Enter the contact's name.")).toBeVisible()
        await check(page)
      })
    })

    test.describe('with an old link', () => {
      test.use({ expectedError: NOT_FOUND })

      test('a record that has gone', async ({ page }) => {
        await page.goto('/deals/999999')
        await expect(page.getByText('This deal no longer exists.')).toBeVisible()
        await check(page)
      })
    })
  })
}
