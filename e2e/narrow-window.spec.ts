import type { Page } from '@playwright/test'
import { daysFromNow, expect, startFresh, test } from './fixtures'

startFresh()

// The narrowest window the app is designed for. Playwright hides scrollbars unless told otherwise,
// and they take up room in a real one.
test.use({
  viewport: { width: 1280, height: 900 },
  launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] },
})

/** The words split across two lines. One with a hyphen may be split there. */
const brokenWords = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((elements) =>
    elements.flatMap((element) => {
      const text = element.firstChild!
      const words = [...element.textContent.matchAll(/[^\s-]+/g)]
      return words
        .filter(({ 0: word, index }) => {
          const range = document.createRange()
          range.setStart(text, index)
          range.setEnd(text, index + word.length)
          return range.getClientRects().length > 1
        })
        .map(([word]) => word)
    }),
  )

test("a deal's stage, value, probability and close date are never cut off", async ({
  page,
  server,
}) => {
  const [organization] = await (await server.get('/api/organizations')).json()
  const data = {
    name: 'The largest deal there can be',
    organization_id: organization.id,
    stage: 'Negotiation',
    value: 999_999_999,
    probability: 100,
    close_date: daysFromNow(-10),
  }
  expect((await server.post('/api/deals', { data })).status()).toBe(201)

  await page.goto('/deals')
  const row = page.getByRole('row', { name: /The largest deal/ })
  await expect(row).toContainText('$999,999,999')
  await expect(row).toContainText('Late')
  const cutOff = await page
    .locator('tbody td:nth-child(n + 4):nth-child(-n + 7)')
    .evaluateAll((cells) =>
      cells.filter((cell) => cell.scrollWidth > cell.clientWidth).map((cell) => cell.textContent),
    )
  expect(cutOff).toEqual([])
})

test("words on the pipeline's cards stay whole", async ({ page }) => {
  await page.goto('/pipeline')
  await expect(page.getByRole('heading', { name: 'Headquarters refit' })).toBeVisible()
  expect(await brokenWords(page, '[data-stage] h3, [data-stage] h3 + p')).toEqual([])
})
