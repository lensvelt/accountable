import { expect, pick, startFresh, test } from './fixtures'
import type { Locator, Page } from '@playwright/test'

startFresh()

const column = (page: Page, stage: string) => page.getByRole('region', { name: stage })
const card = (page: Page, name: string) => page.getByRole('link', { name: new RegExp(`^${name}`) })
const names = (page: Page, stage: string) =>
  column(page, stage).getByRole('heading', { level: 3 }).allTextContents()

/** Presses on a card, moves the mouse to a point over something else, and lets go. */
async function drag(page: Page, from: Locator, to: Locator, part: 'top' | 'bottom') {
  await from.scrollIntoViewIfNeeded()
  const start = (await from.boundingBox())!
  await page.mouse.move(start.x + 50, start.y + 20)
  await page.mouse.down()
  await page.mouse.move(start.x + 60, start.y + 30, { steps: 3 })
  const end = (await to.boundingBox())!
  const y = part === 'top' ? end.y + 4 : end.y + end.height - 4
  await page.mouse.move(end.x + 50, y, { steps: 12 })
  await expect(page.locator('[data-marker]')).toBeVisible()
  await page.mouse.up()
}

/** Waits for the board to save, so a refresh shows what the server holds. */
const saved = (page: Page) => page.waitForResponse((reply) => reply.url().endsWith('/move'))

const dollars = (text: string) => Number(text.replace(/[^\d]/g, ''))

/** Every figure on the board, checked against the cards themselves. */
async function checkTotals(page: Page) {
  let open = 0
  let openExpected = 0
  for (const stage of ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']) {
    const cards = await column(page, stage).getByRole('link').allTextContents()
    const value = cards.reduce((sum, text) => sum + dollars(text.match(/\$[\d,]+/)![0]), 0)
    const shown = await column(page, stage).locator('[data-figure=value]').textContent()
    expect(dollars(shown!)).toBe(value)
    const expected = cards.reduce((sum, text) => {
      const [, percent, amount] = text.match(/(\d+)%\$([\d,]+)/)!
      return sum + (Number(percent) * dollars(amount)) / 100
    }, 0)
    const shownExpected = await column(page, stage).locator('[data-figure=expected]').textContent()
    expect(dollars(shownExpected!)).toBe(Math.round(expected))
    if (stage !== 'Won' && stage !== 'Lost') {
      open += value
      openExpected += expected
    }
  }
  await expect(page.getByTestId('open-totals')).toHaveText(
    `$${open.toLocaleString('en-US')} open, $${Math.round(openExpected).toLocaleString('en-US')} expected revenue`,
  )
}

test.beforeEach(async ({ page }) => {
  await page.goto('/pipeline')
  await expect(card(page, 'Fleet tracking rollout')).toBeVisible()
})

test('drag to another column: stage, probability and totals change, and stay', async ({ page }) => {
  await checkTotals(page)
  const before = await column(page, 'New').locator('[data-figure=value]').textContent()
  const save = saved(page)
  await drag(page, card(page, 'Fleet tracking rollout'), card(page, 'Claims reporting'), 'top')
  await expect(column(page, 'New').locator('[data-figure=value]')).not.toHaveText(before!)
  await checkTotals(page)
  await save
  await page.reload()
  await expect(card(page, 'Fleet tracking rollout')).toBeVisible()
  expect((await names(page, 'Proposal')).slice(0, 3)).toEqual([
    'Headquarters refit',
    'Fleet tracking rollout',
    'Claims reporting',
  ])
  await checkTotals(page)

  await page.goto('/deals?q=Fleet')
  const row = page.getByRole('row', { name: /Fleet tracking rollout/ })
  await expect(row).toContainText('Proposal')
  await expect(row).toContainText('50%')
})

test('drag to a new place in the same column, down and up', async ({ page }) => {
  const order = await names(page, 'Negotiation')
  let save = saved(page)
  await drag(page, card(page, order[0]), card(page, order[2]), 'bottom')
  const down = [order[1], order[2], order[0], ...order.slice(3)]
  await expect.poll(() => names(page, 'Negotiation')).toEqual(down)
  await save
  await page.reload()
  await expect.poll(() => names(page, 'Negotiation')).toEqual(down)

  save = saved(page)
  await drag(page, card(page, order[0]), card(page, order[1]), 'top')
  await expect.poll(() => names(page, 'Negotiation')).toEqual(order)
  await save
  await card(page, order[0]).click()
  await expect(page.getByRole('heading', { name: 'Timeline' })).toBeVisible()
  await expect(page.getByText('from Negotiation to')).toHaveCount(0)
})

test('drag into an empty column, and below the last card', async ({ page }) => {
  for (const name of await names(page, 'Qualified')) {
    const { id } = (await (await page.request.get('/api/deals')).json()).find(
      (deal: { name: string }) => deal.name === name,
    )
    await page.request.post(`/api/deals/${id}/move`, { data: { stage: 'New', place: 99 } })
  }
  await page.reload()
  await expect(page.getByText('No deals in Qualified')).toBeVisible()
  let save = saved(page)
  await drag(
    page,
    card(page, 'Payroll changeover'),
    page.locator('[data-stage=Qualified]'),
    'bottom',
  )
  await save
  save = saved(page)
  await drag(page, card(page, 'Cold chain'), page.locator('[data-stage=Qualified]'), 'bottom')
  await save
  await page.reload()
  await expect
    .poll(() => names(page, 'Qualified'))
    .toEqual(['Payroll changeover', 'Cold chain monitoring'])
})

test('a click opens the deal, and a drag does not', async ({ page }) => {
  await drag(page, card(page, 'Claims reporting'), card(page, 'Claims reporting'), 'top')
  await expect(page).toHaveURL('/pipeline')
  await card(page, 'Claims reporting').click()
  await expect(page.getByRole('heading', { level: 1, name: 'Claims reporting' })).toBeVisible()
})

test('move a card by keyboard', async ({ page }) => {
  await card(page, 'Headquarters refit').focus()
  const save = saved(page)
  await page.keyboard.press('Space')
  await expect(page.getByTestId('announcement')).toHaveText(/^Picked up Headquarters refit/)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Space')
  await save
  expect((await names(page, 'Negotiation'))[1]).toBe('Headquarters refit')
  await expect(card(page, 'Headquarters refit')).toBeFocused()
  await page.reload()
  await expect.poll(async () => (await names(page, 'Negotiation'))[1]).toBe('Headquarters refit')
  await card(page, 'Headquarters refit').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Moved from Proposal to Negotiation').first()).toBeVisible()
})

test('add a deal in a column, arriving at the top', async ({ page }) => {
  await page.getByRole('button', { name: 'Add deal in Negotiation' }).click()
  const form = page.getByRole('dialog')
  await expect(form.getByLabel('Stage')).toHaveValue('Negotiation')
  await expect(form.getByLabel('Probability')).toHaveValue('75')
  await form.getByLabel('Name').fill('Zinc plating line')
  await pick(page, 'Organization', 'Redwood Furniture')
  await form.getByLabel('Value').fill('12500')
  await form.getByRole('button', { name: 'Save deal' }).click()
  await expect.poll(async () => (await names(page, 'Negotiation'))[0]).toBe('Zinc plating line')
  await checkTotals(page)
  await page.reload()
  await expect.poll(async () => (await names(page, 'Negotiation'))[0]).toBe('Zinc plating line')
})

test('the page itself never scrolls, only the columns', async ({ page }) => {
  await page.goto('/pipeline')
  await expect(page.getByRole('region', { name: 'New', exact: true })).toBeVisible()
  const spare = await page.evaluate(
    () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
  )
  expect(spare).toBe(0)
})

test('late deals say so on their card', async ({ page }) => {
  await expect(card(page, 'Claims reporting')).toContainText('Late')
  await expect(card(page, 'Five-site yard')).not.toContainText('Late')
})

test.describe('a failed save', () => {
  test.use({ expectedError: /status of 500/ })

  test('puts the card and figures back, and explains', async ({ page }) => {
    await page.route('**/move', (route) =>
      route.fulfill({ status: 500, json: { message: 'Something went wrong.' } }),
    )
    const before = await names(page, 'Won')
    const totals = await page.getByTestId('open-totals').textContent()
    await drag(page, card(page, 'Claims reporting'), page.locator('[data-stage=Won]'), 'top')
    await expect(page.getByText(/The move wasn't saved/).first()).toBeVisible()
    await expect.poll(() => names(page, 'Won')).toEqual(before)
    await expect(page.getByTestId('open-totals')).toHaveText(totals!)
  })
})
