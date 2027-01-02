import type { Page } from '@playwright/test'
import { expect, NINA, NOBODY, PASSWORD, SAM, signIn, signOut, startFresh, test } from './fixtures'

startFresh()
test.use({ storageState: NOBODY })

const title = (page: Page, name: string) => page.getByRole('heading', { level: 1, name })
const emailBox = (page: Page) => page.getByLabel('Email')

test('signed out, every page shows only the sign-in screen', async ({ page }) => {
  for (const address of ['/', '/organizations', '/contacts/1', '/deals', '/pipeline', '/nowhere']) {
    await page.goto(address)
    await expect(title(page, 'Accountable')).toBeVisible()
    await expect(emailBox(page)).toBeFocused()
    await expect(page.getByRole('navigation')).toHaveCount(0)
    await expect(page.getByRole('link')).toHaveCount(0)
  }
  expect((await page.request.get('/api/deals')).status()).toBe(401)
})

test.describe('with the wrong details', () => {
  test.use({ expectedError: /status of 400/ })

  test('it says so without saying which was wrong, and keeps the email', async ({ page }) => {
    const message = "That email and password don't match an account."
    await page.goto('/')
    await signIn(page, NINA, 'wrong')
    await expect(page.getByRole('alert')).toHaveText(message)
    await expect(emailBox(page)).toHaveValue(NINA)
    await signIn(page, 'nobody@example.com', PASSWORD)
    await expect(emailBox(page)).toHaveValue('nobody@example.com')
    await expect(page.getByRole('alert')).toHaveText(message)
  })
})

test('signing in opens the page that was asked for, and lasts', async ({ page, context }) => {
  await page.goto('/deals?q=Annual')
  await emailBox(page).fill(NINA)
  await page.keyboard.press('Tab')
  await page.keyboard.type(PASSWORD)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: 'Annual support contract' })).toBeVisible()
  await expect(page).toHaveURL('/deals?q=Annual')
  await page.reload()
  await expect(page.getByRole('link', { name: 'Annual support contract' })).toBeVisible()

  const another = await context.newPage()
  await another.goto('/contacts')
  await expect(title(another, 'Contacts')).toBeVisible()
})

test('signing out works in every tab, and lasts', async ({ page, context }) => {
  await page.goto('/')
  await signIn(page)
  await expect(title(page, 'Dashboard')).toBeVisible()
  const another = await context.newPage()
  await another.goto('/contacts')
  await expect(title(another, 'Contacts')).toBeVisible()

  await signOut(page)
  for (const tab of [page, another]) {
    await expect(emailBox(tab)).toBeVisible()
    await expect(tab.getByRole('alert')).toHaveCount(0)
    await tab.reload()
    await expect(emailBox(tab)).toBeVisible()
  }
})

test.describe('when a sign-in ends by itself', () => {
  test.use({ expectedError: /status of 40[01]/ })

  test('the sign-in screen appears and says so', async ({ page }) => {
    await page.goto('/')
    await signIn(page)
    await expect(title(page, 'Dashboard')).toBeVisible()
    // As if the account had been removed: neither the pass nor its renewal is accepted now.
    await page.evaluate(() => {
      const name = 'accountable-sign-in'
      const session = JSON.parse(localStorage.getItem(name)!)
      const spoiled = { ...session, access_token: 'a.b.c', refresh_token: 'a.b.c' }
      localStorage.setItem(name, JSON.stringify(spoiled))
    })
    await page.getByRole('link', { name: 'Contacts' }).click()
    await expect(page.getByRole('alert')).toHaveText(
      'You have been signed out. Sign in again to carry on.',
    )
    await signIn(page)
    await expect(title(page, 'Contacts')).toBeVisible()
  })
})

test('two people each show on what they added and changed', async ({ page }) => {
  await page.goto('/organizations')
  await signIn(page, NINA)
  await page.getByRole('button', { name: 'Add organization' }).click()
  await page.getByRole('dialog').getByLabel('Name').fill('Zephyr Tools')
  await page.keyboard.press('Enter')
  await page.getByRole('link', { name: 'Zephyr Tools' }).click()
  await expect(page.getByText(/^Added by Nina Hart, /)).toBeVisible()
  await expect(page.getByText(/^Last changed by/)).toHaveCount(0)

  await signOut(page)
  await signIn(page, SAM)
  await expect(page.getByText(/^Added by Nina Hart, /)).toBeVisible()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByRole('dialog').getByLabel('Industry').fill('Hardware')
  await page.getByRole('button', { name: 'Save organization' }).click()
  await expect(page.getByText(/^Last changed by Sam Okoye, /)).toBeVisible()
  await expect(page.getByText(/^Added by Nina Hart, /)).toBeVisible()

  await page.goto('/deals?q=Annual')
  await page.getByRole('link', { name: 'Annual support contract' }).click()
  await page.getByLabel('What happened').fill('Checked the dates')
  await page.getByRole('button', { name: 'Save note' }).click()
  const logged = page.getByRole('listitem').filter({ hasText: 'Checked the dates' })
  await expect(logged).toContainText('Sam Okoye')
})
