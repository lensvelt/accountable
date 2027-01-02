import type { Locator, Page } from '@playwright/test'
import { expect, NOT_FOUND, openInDarkMode, resetData, startFresh, test } from './fixtures'

startFresh()

const LIGHT_PAGE = 'rgb(240, 244, 245)'
const DARK_PAGE = 'rgb(4, 35, 46)'
const WHITE = 'rgb(255, 255, 255)'
const TEAL = 'rgb(7, 49, 62)'
const FLOATING = 'rgb(22, 64, 79)'
const LATE_ON_FLOATING = 'rgb(122, 42, 74)'
const MIST = 'rgb(205, 216, 219)'
const MIDNIGHT = 'rgb(7, 59, 76)'

const toDark = (page: Page) => page.getByRole('button', { name: 'Switch to dark mode' })
const toLight = (page: Page) => page.getByRole('button', { name: 'Switch to light mode' })
const panel = (page: Page) => page.getByRole('region', { name: 'Open pipeline' })

const expectBackground = (element: Locator, color: string) =>
  expect(element).toHaveCSS('background-color', color)
const expectPage = (page: Page, color: string) => expectBackground(page.locator('body'), color)

test('the button switches modes, and the choice is remembered after a reload', async ({ page }) => {
  await page.goto('/')
  await expectPage(page, LIGHT_PAGE)
  await expectBackground(panel(page), WHITE)

  await toDark(page).click()
  await expectPage(page, DARK_PAGE)
  await expectBackground(panel(page), TEAL)
  await page.reload()
  await expect(toLight(page)).toBeVisible()
  await expectPage(page, DARK_PAGE)
  await expectBackground(panel(page), TEAL)

  await toLight(page).click()
  await expectPage(page, LIGHT_PAGE)
  await page.reload()
  await expect(toDark(page)).toBeVisible()
  await expectPage(page, LIGHT_PAGE)
  await expectBackground(panel(page), WHITE)
})

test.describe('on a computer set to dark', () => {
  test.use({ colorScheme: 'dark' })

  test('the app still starts light', async ({ page }) => {
    await page.goto('/')
    await expect(toDark(page)).toBeVisible()
    await expectPage(page, LIGHT_PAGE)
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  })
})

test.describe('on every page', () => {
  test.use({ expectedError: NOT_FOUND })

  test('the button is there, and the mode carries from page to page', async ({ page }) => {
    await page.goto('/')
    await toDark(page).click()
    for (const name of ['Organizations', 'Contacts', 'Deals', 'Pipeline', 'Dashboard']) {
      await page.getByRole('navigation').getByRole('link', { name }).click()
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
      await expect(toLight(page)).toBeVisible()
      await expectPage(page, DARK_PAGE)
    }
    await page.goto('/deals?q=Annual')
    await page.getByRole('link', { name: 'Annual support contract' }).click()
    await expect(page.getByRole('heading', { name: 'Timeline' })).toBeVisible()
    await expect(toLight(page)).toBeVisible()
    for (const address of ['/nowhere', '/deals/999999']) {
      await page.goto(address)
      await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
      await expect(toLight(page)).toBeVisible()
      await expectPage(page, DARK_PAGE)
    }
  })
})

test('what was typed is kept when the mode changes', async ({ page }) => {
  await page.goto('/contacts')
  const search = page.getByRole('searchbox')
  await search.fill('Mina')
  await toDark(page).click()
  await expect(search).toHaveValue('Mina')
  await page.getByRole('link', { name: 'Mina Park' }).click()

  const description = page.getByLabel('What happened')
  await description.fill('Half a thought')
  await toLight(page).click()
  await expectPage(page, LIGHT_PAGE)
  await expect(description).toHaveValue('Half a thought')
})

test('a page opens dark, before the app has loaded', async ({ page }) => {
  await openInDarkMode(page)
  let letGo = () => {}
  const held = new Promise<void>((resolve) => (letGo = resolve))
  await page.route('**/src/main.tsx', async (route) => {
    await held
    await route.continue()
  })
  await page.goto('/', { waitUntil: 'commit' })
  await expectPage(page, DARK_PAGE)
  await expect(page.locator('#root')).toBeEmpty()
  letGo()
  await expect(toLight(page)).toBeVisible()
})

test('with storage blocked, the button works until the page is reloaded', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError')
      },
    }),
  )
  await page.goto('/')
  await toDark(page).click()
  await expectPage(page, DARK_PAGE)
  await page.reload()
  await expect(toDark(page)).toBeVisible()
  await expectPage(page, LIGHT_PAGE)
})

test('resetting the sample data leaves the choice alone', async ({ page }) => {
  await page.goto('/')
  await toDark(page).click()
  resetData()
  await page.reload()
  await expect(toLight(page)).toBeVisible()
  await expectPage(page, DARK_PAGE)
})

test('a card being dragged stands out from the cards under it', async ({ page }) => {
  await openInDarkMode(page)
  await page.goto('/pipeline')
  const card = page.getByRole('link', { name: /^Claims reporting/ })
  await expectBackground(card, TEAL)
  const from = (await card.boundingBox())!
  await page.mouse.move(from.x + 40, from.y + 20)
  await page.mouse.down()
  await page.mouse.move(from.x + 80, from.y + 60, { steps: 5 })
  const dragged = page.locator('.cursor-grabbing')
  await expectBackground(dragged, FLOATING)
  await expectBackground(dragged.getByText('Late'), LATE_ON_FLOATING)
  await page.keyboard.press('Escape')
  await page.mouse.up()
})

test("everything that opens over a page is dark, and so are the browser's own parts", async ({
  page,
}) => {
  await openInDarkMode(page)
  await page.goto('/')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await page.getByTestId('funnel-Proposal').hover()
  await expectBackground(page.getByTestId('hover-card'), FLOATING)

  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  await expectBackground(page.getByRole('dialog', { name: 'Add deal' }), TEAL)
  await page.getByRole('combobox', { name: 'Organization' }).click()
  await expectBackground(page.getByRole('dialog', { name: 'Choose organization' }), FLOATING)

  await page.goto('/contacts')
  await page
    .getByRole('button', { name: /^Edit / })
    .first()
    .click()
  await page.getByRole('button', { name: 'Save contact' }).click()
  const message = page.getByRole('listitem').filter({ hasText: 'Contact saved' })
  await expectBackground(message, MIST)
  await expect(message).toHaveCSS('color', MIDNIGHT)
})

test('the button stays level with the first line of a long title', async ({ page }) => {
  await page.goto('/contacts?q=Mina')
  await page.getByRole('link', { name: 'Mina Park' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Mina Park' })).toBeVisible()
  const before = (await toDark(page).boundingBox())!

  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  const longName = 'Mina Park '.repeat(15).trim()
  await page.getByRole('dialog').getByLabel('Name').fill(longName)
  await page.getByRole('button', { name: 'Save contact' }).click()
  const title = page.getByRole('heading', { level: 1, name: longName })
  await expect(title).toBeVisible()
  expect((await title.boundingBox())!.height).toBeGreaterThan(60)
  expect((await toDark(page).boundingBox())!.y).toBeCloseTo(before.y, 0)
})
