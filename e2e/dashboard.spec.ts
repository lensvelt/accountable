import type { APIRequestContext, Page } from '@playwright/test'
import { daysFromNow, expect, startFresh, test } from './fixtures'

startFresh()

type DealRecord = {
  name: string
  stage: string
  value: number
  probability: number
  close_date: string | null
  late: boolean
}

/** "March 2026" as the small card writes it: "Mar 2026". */
const shortName = (month: string) => month.replace(/^(\w{3})\w*/, '$1')

const dollars = (amount: number) => `$${Math.round(amount).toLocaleString('en-US')}`
const sum = (deals: DealRecord[]) => deals.reduce((total, { value }) => total + value, 0)
const allDeals = async (server: APIRequestContext): Promise<DealRecord[]> =>
  (await server.get('/api/deals')).json()

const tile = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const figure = (page: Page, name: string) => tile(page, name).getByTestId('figure')
const card = (page: Page) => page.getByTestId('hover-card')
const revenueChart = (page: Page) => page.getByRole('slider', { name: /Revenue won by month/ })

/** The rows of a chart's text version, without its headings. */
async function textVersion(page: Page, caption: string) {
  const table = page.getByRole('table', { name: caption })
  await expect(table).toBeAttached()
  return table
    .getByRole('row')
    .evaluateAll((rows) =>
      rows.slice(1).map((row) => [...row.children].map((cell) => cell.textContent)),
    )
}

test('every figure equals what the deals add up to', async ({ page, server }) => {
  const deals = await allDeals(server)
  const won = deals.filter(({ stage }) => stage === 'Won')
  const open = deals.filter(({ stage }) => stage !== 'Won' && stage !== 'Lost')
  const thisMonth = won.filter((deal) => deal.close_date!.startsWith(daysFromNow(0).slice(0, 7)))
  const expected = open.reduce((total, deal) => total + deal.value * deal.probability, 0) / 100

  await page.goto('/')
  await expect(figure(page, 'Revenue won this month')).toHaveText(dollars(sum(thisMonth)))
  await expect(figure(page, 'Deals won this month')).toHaveText(String(thisMonth.length))
  await expect(figure(page, 'Open pipeline')).toHaveText(dollars(sum(open)))
  await expect(figure(page, 'Expected revenue')).toHaveText(dollars(expected))
  await expect(tile(page, 'Open pipeline').first()).toContainText(`${open.length} open deals`)

  const revenue = await textVersion(page, 'Revenue won by month')
  expect(revenue).toHaveLength(12)
  const months = [...new Set(won.map(({ close_date }) => close_date!.slice(0, 7)))].sort()
  expect(revenue.map(([, amount]) => amount)).toEqual(
    months.map((month) => dollars(sum(won.filter((deal) => deal.close_date!.startsWith(month))))),
  )
  const stages = await textVersion(page, 'Open pipeline')
  for (const [stage, count, value] of stages) {
    const here = open.filter((deal) => deal.stage === stage)
    expect([count, value]).toEqual([String(here.length), dollars(sum(here))])
  }
  const funnel = await textVersion(page, 'Sales funnel')
  expect(funnel.map(([stage]) => stage)).toEqual([
    'New',
    'Qualified',
    'Proposal',
    'Negotiation',
    'Won',
  ])
  expect(funnel[0][1]).toBe(dollars(sum(deals)))
  expect(funnel[4].slice(1)).toEqual([
    dollars(sum(won)),
    `${Math.round((sum(won) / sum(deals)) * 100)}%`,
    `${won.length} deals won`,
  ])

  const late = deals.filter((deal) => deal.late).length
  await expect(page.getByTestId('summary')).toHaveText(
    `3 follow-ups are overdue and ${late} deals are late.`,
  )
})

test('pointing at a month highlights it in both charts', async ({ page }) => {
  await page.goto('/')
  const revenue = await textVersion(page, 'Revenue won by month')
  const deals = await textVersion(page, 'Deals won by month')
  const chart = (await revenueChart(page).boundingBox())!
  const step = (chart.width - 84) / 11
  await page.mouse.move(chart.x + 50 + step * 7, chart.y + 120)
  await expect(card(page)).toContainText(shortName(revenue[7][0]!))
  await expect(card(page)).toContainText(revenue[7][1]!)
  await expect(card(page)).toContainText(new RegExp(`${deals[7][1]} deals? won`))
  await expect(card(page)).toContainText(/(more|less) than|Same as/)
  await expect(page.getByTestId('deals-won').locator('g[opacity="0.4"]')).toHaveCount(11)

  const bars = (await page.getByTestId('deals-won').boundingBox())!
  await page.mouse.move(bars.x + (bars.width * 11.5) / 12, bars.y + 100)
  await expect(card(page)).toContainText(`${shortName(revenue[11][0]!)}, so far`)
  await page.mouse.move(5, 5)
  await expect(card(page)).toHaveCount(0)
})

test('pointing at a stage fades the others and shows exact figures', async ({ page }) => {
  await page.goto('/')
  const funnel = await textVersion(page, 'Sales funnel')
  await page.getByTestId('funnel-Proposal').hover()
  await expect(card(page)).toContainText(funnel[2][1]!)
  await expect(card(page)).toContainText(`${funnel[3][1]} moved on`)
  await expect(page.getByTestId('funnel-New')).toHaveAttribute('opacity', '0.35')
  await expect(page.getByTestId('funnel-Proposal')).toHaveAttribute('opacity', '1')

  const open = await textVersion(page, 'Open pipeline')
  await page.getByTestId('open-Qualified').hover()
  await expect(card(page)).toContainText(open[1][3]!)
  await expect(card(page)).toContainText(`expected of ${open[1][2]}`)
})

test('the revenue chart can be read with the arrow keys', async ({ page }) => {
  await page.goto('/')
  const months = await textVersion(page, 'Revenue won by month')
  const chart = revenueChart(page)
  await chart.focus()
  await page.keyboard.press('ArrowLeft')
  await expect(chart).toHaveAttribute('aria-valuetext', new RegExp(`^${months[11][0]}: `))
  await page.keyboard.press('ArrowLeft')
  await expect(card(page)).toContainText(shortName(months[10][0]!))
  await expect(card(page)).toContainText(months[10][1]!)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(card(page)).toContainText(shortName(months[11][0]!))
  await page.keyboard.press('Escape')
  await expect(card(page)).toHaveCount(0)
})

test('winning a deal raises revenue by its value', async ({ page, server }) => {
  const deals = await allDeals(server)
  const deal = deals.find(({ name }) => name === 'Claims reporting')!
  await page.goto('/')
  await expect(figure(page, 'Deals won this month')).toHaveText(/^[1-9]/)
  await page.waitForTimeout(1300)
  const before = Number(
    (await figure(page, 'Revenue won this month').textContent())!.replace(/\D/g, ''),
  )

  await page.getByRole('link', { name: 'Pipeline' }).click()
  const from = (await page.getByRole('link', { name: /^Claims reporting/ }).boundingBox())!
  const to = (await page.locator('[data-stage=Won]').boundingBox())!
  const save = page.waitForResponse((reply) => reply.url().endsWith('/move'))
  await page.mouse.move(from.x + 40, from.y + 20)
  await page.mouse.down()
  await page.mouse.move(to.x + 60, to.y + 30, { steps: 10 })
  await page.mouse.up()
  await save

  await page.getByRole('link', { name: 'Dashboard', exact: true }).click()
  await expect(figure(page, 'Revenue won this month')).toHaveText(dollars(before + deal.value))
  await expect(page.getByTestId('summary')).toContainText('4 deals are late')
  await expect(page.getByText('Moved from Proposal to Won')).toBeVisible()
})

test('a follow-up can be marked done there and then', async ({ page }) => {
  await page.goto('/')
  const followUps = page.getByRole('button', { name: /^Mark done/ })
  await expect(followUps).toHaveCount(11)
  const first = (await followUps.first().getAttribute('aria-label'))!
  const second = (await followUps.nth(1).getAttribute('aria-label'))!
  await followUps.first().focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: first })).toHaveCount(0)
  await expect(page.getByRole('button', { name: second })).toBeFocused()
  await expect(page.getByTestId('summary')).toContainText('2 follow-ups are overdue')
  await page.reload()
  await expect(followUps).toHaveCount(10)
})

test.describe('movement', () => {
  /** Every figure the first tile has shown, from the moment the page opened. */
  const watch = async (page: Page) => {
    await page.addInitScript(() => {
      const seen = new Set<string>()
      Object.assign(window, { seen })
      new MutationObserver(() => {
        const text = document.querySelector('[data-testid=figure]')?.textContent
        if (text) seen.add(text)
      }).observe(document, { subtree: true, childList: true, characterData: true })
    })
    await page.goto('/')
    await expect(figure(page, 'Revenue won this month')).toBeVisible()
    await page.waitForTimeout(1300)
    return page.evaluate(() => (window as unknown as { seen: Set<string> }).seen.size)
  }

  test('figures rise into place', async ({ page }) => {
    // At least a start and an end. A busy computer may draw few steps in between.
    expect(await watch(page)).toBeGreaterThan(1)
  })

  test('nothing moves when the computer asks for less movement', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect(await watch(page)).toBe(1)
  })
})
