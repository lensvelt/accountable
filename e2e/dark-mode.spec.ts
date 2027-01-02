import type { Locator, Page } from '@playwright/test'
import {
  expect,
  NINA,
  NOT_FOUND,
  openInDarkMode,
  openMenu,
  resetData,
  signIn,
  signOut,
  startFresh,
  test,
} from './fixtures'

startFresh()

const LIGHT_PAGE = 'rgb(240, 244, 245)'
const DARK_PAGE = 'rgb(4, 35, 46)'
const WHITE = 'rgb(255, 255, 255)'
const TEAL = 'rgb(7, 49, 62)'
const FLOATING = 'rgb(22, 64, 79)'
const LATE_ON_FLOATING = 'rgb(122, 42, 74)'
const MIST = 'rgb(205, 216, 219)'
const MIDNIGHT = 'rgb(7, 59, 76)'

const theme = (page: Page, name: string) => page.getByRole('menuitemradio', { name })
const panel = (page: Page) => page.getByRole('region', { name: 'Open pipeline' })

const expectBackground = (element: Locator, color: string) =>
  expect(element).toHaveCSS('background-color', color)
const expectPage = (page: Page, color: string) => expectBackground(page.locator('body'), color)

/** Chooses a theme from the menu, then closes it. */
async function choose(page: Page, name: string) {
  await openMenu(page)
  await theme(page, name).click()
  await expect(theme(page, name)).toBeChecked()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
}

test('the menu says who is signed in, and is opened and closed by keyboard', async ({ page }) => {
  await page.goto('/')
  const button = page.getByRole('button', { name: 'Menu for Nina Hart' })
  await expect(button.getByText('NH', { exact: true })).toBeVisible()
  await button.press('Enter')
  const menu = page.getByRole('menu')
  await expect(menu).toContainText('Nina Hart')
  await expect(menu).toContainText(NINA)
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(button).toBeFocused()
})

test('a theme changes at once with the menu left open, and is remembered', async ({ page }) => {
  await page.goto('/')
  await expectPage(page, LIGHT_PAGE)
  await expectBackground(panel(page), WHITE)
  await openMenu(page)
  await expect(theme(page, 'Light')).toBeChecked()
  await theme(page, 'Dark').click()
  await expect(theme(page, 'Dark')).toBeChecked()
  await expectPage(page, DARK_PAGE)
  await expectBackground(panel(page), TEAL)

  await page.reload()
  await expectPage(page, DARK_PAGE)
  await choose(page, 'Light')
  await page.reload()
  await expectPage(page, LIGHT_PAGE)
  await expectBackground(panel(page), WHITE)
})

test('the theme stays after signing out', async ({ page }) => {
  await page.goto('/')
  await choose(page, 'Dark')
  await signOut(page)
  await expect(page.getByLabel('Email')).toBeVisible()
  await expectPage(page, DARK_PAGE)
  await page.reload()
  await expect(page.getByLabel('Email')).toBeVisible()
  await expectPage(page, DARK_PAGE)
})

test('System follows the device, while the app is open and when it opens', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  // Light until someone chooses otherwise.
  await expect(panel(page)).toBeVisible()
  await expectPage(page, LIGHT_PAGE)
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')

  await choose(page, 'System')
  await expectPage(page, DARK_PAGE)
  await page.emulateMedia({ colorScheme: 'light' })
  await expectPage(page, LIGHT_PAGE)
  await page.emulateMedia({ colorScheme: 'dark' })
  await expectPage(page, DARK_PAGE)
  await page.reload()
  await expectPage(page, DARK_PAGE)
  await openMenu(page)
  await expect(theme(page, 'System')).toBeChecked()
})

test.describe('on every page', () => {
  test.use({ expectedError: NOT_FOUND })

  test('the menu is there, and the mode carries from page to page', async ({ page }) => {
    const menu = page.getByRole('button', { name: 'Menu for Nina Hart' })
    await page.goto('/')
    await choose(page, 'Dark')
    for (const name of ['Organizations', 'Contacts', 'Deals', 'Pipeline', 'Dashboard']) {
      await page.getByRole('navigation').getByRole('link', { name }).click()
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
      await expect(menu).toBeVisible()
      await expectPage(page, DARK_PAGE)
    }
    for (const address of ['/nowhere', '/deals/999999']) {
      await page.goto(address)
      await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
      await expect(menu).toBeVisible()
      await expectPage(page, DARK_PAGE)
    }
  })
})

test('what was typed is kept when the theme changes', async ({ page }) => {
  await page.goto('/contacts?q=Mina')
  await page.getByRole('link', { name: 'Mina Park' }).click()
  const description = page.getByLabel('What happened')
  await description.fill('Half a thought')
  await choose(page, 'Dark')
  await expectPage(page, DARK_PAGE)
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
  await expect(panel(page)).toBeVisible()
  await expectPage(page, DARK_PAGE)
})

test('with storage blocked, a theme works until the page is reloaded', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError')
      },
    }),
  )
  // A sign-in can't be kept either.
  await page.goto('/')
  await signIn(page)
  await choose(page, 'Dark')
  await expectPage(page, DARK_PAGE)
  await page.reload()
  await expect(page.getByLabel('Email')).toBeVisible()
  await expectPage(page, LIGHT_PAGE)
})

test('resetting the sample data leaves the choice alone', async ({ page }) => {
  await page.goto('/')
  await choose(page, 'Dark')
  resetData()
  await page.reload()
  await expect(panel(page)).toBeVisible()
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
