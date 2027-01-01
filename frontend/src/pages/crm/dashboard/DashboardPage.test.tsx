import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Dashboard, Month } from '../../../api/types'
import { entry, fakeServer, show } from '../../../test-utils'
import { DashboardPage } from './DashboardPage'

/** Leaves the months of the revenue chart 50 pixels apart, starting 50 from its left edge. */
const CHART_WIDTH = 634
const revenueX = (index: number) => 50 + index * 50
const dealsX = (index: number) => ((index + 0.5) * CHART_WIDTH) / 12

const month = (name: string, revenue: number, deals: number): Month => ({
  month: `${name}-01`,
  revenue,
  deals,
})

const MONTHS = [
  month('2025-04', 10_000, 1),
  month('2025-05', 20_000, 2),
  month('2025-06', 0, 0),
  month('2025-07', 30_000, 3),
  month('2025-08', 30_000, 1),
  month('2025-09', 12_000, 1),
  month('2025-10', 45_000, 4),
  month('2025-11', 5_000, 1),
  month('2025-12', 60_000, 5),
  month('2026-01', 8_000, 1),
  month('2026-02', 24_000, 2),
  month('2026-03', 16_500, 1),
]

const dashboard = (fields: Partial<Dashboard> = {}): Dashboard => ({
  today: '2026-03-14',
  months: MONTHS,
  open_stages: [
    { stage: 'New', count: 4, value: 40_000, expected_cents: 400_000 },
    { stage: 'Qualified', count: 2, value: 20_000, expected_cents: 500_000 },
    { stage: 'Proposal', count: 1, value: 30_000, expected_cents: 1_500_000 },
    { stage: 'Negotiation', count: 1, value: 10_000, expected_cents: 750_050 },
  ],
  open: { count: 8, value: 100_000, expected_cents: 3_150_050 },
  funnel: [
    { stage: 'New', value: 400_000 },
    { stage: 'Qualified', value: 360_000 },
    { stage: 'Proposal', value: 340_000 },
    { stage: 'Negotiation', value: 300_000 },
    { stage: 'Won', value: 260_500 },
  ],
  late_deals: 5,
  overdue_follow_ups: 3,
  follow_ups: [],
  recent: [],
  ...fields,
})

const NOTHING = dashboard({
  months: MONTHS.map((each) => ({ ...each, revenue: 0, deals: 0 })),
  open_stages: dashboard().open_stages.map(({ stage }) => ({
    stage,
    count: 0,
    value: 0,
    expected_cents: 0,
  })),
  open: { count: 0, value: 0, expected_cents: 0 },
  funnel: dashboard().funnel.map(({ stage }) => ({ stage, value: 0 })),
  late_deals: 0,
  overdue_follow_ups: 0,
})

beforeEach(() => {
  // jsdom has no layout and no motion setting, so the charts are given a width and keep still.
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }))
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(CHART_WIDTH)
})
afterEach(() => {
  vi.restoreAllMocks()
})

async function open(data = dashboard()) {
  fakeServer(() => ({ body: data }))
  show(<DashboardPage />)
  await screen.findByRole('region', { name: 'Revenue won this month' })
}

const tile = (name: string) => screen.getByRole('region', { name })
const figure = (name: string) => within(tile(name)).getByTestId('figure')
const revenueChart = () => screen.getByRole('slider', { name: /^Revenue won by month/ })
const dealsChart = () => screen.getByTestId('deals-won')
const card = () => screen.getByTestId('hover-card')

const textVersion = (caption: string) =>
  within(screen.getByRole('table', { name: caption }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => [...row.children].map((cell) => cell.textContent))

test('the headline figures come with a line of context', async () => {
  await open()
  expect(screen.getByText('Mar 14, 2026')).toBeVisible()
  expect(figure('Revenue won this month')).toHaveTextContent(/^\$16,500$/)
  expect(tile('Revenue won this month')).toHaveTextContent('$24,000 last month')
  expect(figure('Deals won this month')).toHaveTextContent(/^1$/)
  expect(tile('Deals won this month')).toHaveTextContent('2 last month')
  expect(figure('Open pipeline')).toHaveTextContent(/^\$100,000$/)
  expect(tile('Open pipeline')).toHaveTextContent('8 open deals')
  expect(figure('Expected revenue')).toHaveTextContent(/^\$31,501$/)
  expect(tile('Expected revenue')).toHaveTextContent('Value times probability')
  // The ring: expected revenue as a share of the open pipeline.
  expect(within(tile('Expected revenue')).getByText('32%')).toBeVisible()
})

test('the small graphics follow the last 8 months of deals and the open stages', async () => {
  await open()
  const sizes = (name: string, side: 'width' | 'height') =>
    [...tile(name).querySelectorAll('svg rect')].map((bar) => Number(bar.getAttribute(side)))

  const heights = sizes('Deals won this month', 'height')
  const busiest = Math.max(...heights)
  // August to March, as shares of the 5 deals won in December.
  expect(heights.map((height) => Math.round((height / busiest) * 5))).toEqual([
    1, 1, 4, 1, 5, 1, 2, 1,
  ])
  const [newest, qualified, proposal, negotiation] = sizes('Open pipeline', 'width')
  expect(newest).toBeGreaterThan(proposal)
  expect(proposal).toBeGreaterThan(qualified)
  expect(qualified).toBeGreaterThan(negotiation)
})

test('a figure of $10 million or more is shortened, with the full figure on hover', async () => {
  await open(dashboard({ open: { count: 1, value: 12_345_678, expected_cents: 999_999_900 } }))
  expect(figure('Open pipeline')).toHaveTextContent(/^\$12.35M$/)
  expect(figure('Open pipeline')).toHaveAttribute('title', '$12,345,678')
  expect(tile('Open pipeline')).toHaveTextContent('1 open deal')
  expect(figure('Expected revenue')).toHaveTextContent(/^\$9,999,999$/)
})

test.each([
  [0, 0, 'No overdue follow-ups and no late deals.'],
  [3, 5, '3 follow-ups are overdue and 5 deals are late.'],
  [1, 0, '1 follow-up is overdue and no deals are late.'],
  [0, 1, 'No follow-ups are overdue and 1 deal is late.'],
])('the summary for %i overdue and %i late', async (overdue_follow_ups, late_deals, words) => {
  await open(dashboard({ overdue_follow_ups, late_deals }))
  expect(screen.getByTestId('summary')).toHaveTextContent(words)
})

test('each monthly chart has its total and a text version', async () => {
  await open()
  expect(screen.getByText('in 12 months')).toHaveTextContent('$260,500 in 12 months')
  expect(screen.getByText('in total')).toHaveTextContent('22 in total')

  const revenue = textVersion('Revenue won by month')
  expect(revenue).toHaveLength(12)
  expect(revenue[0]).toEqual(['April 2025', '$10,000'])
  expect(revenue[2]).toEqual(['June 2025', '$0'])
  expect(revenue[11]).toEqual(['March 2026', '$16,500'])

  const deals = textVersion('Deals won by month')
  expect(deals.map(([, count]) => Number(count))).toEqual([1, 2, 0, 3, 1, 1, 4, 1, 5, 1, 2, 1])
  expect(deals[8][0]).toBe('December 2025')
})

test('the revenue chart marks the best month and the average of the finished months', async () => {
  await open()
  const chart = within(revenueChart())
  expect(chart.getByText('$60K', { selector: '.font-semibold' })).toBeVisible()
  // $244,000 over 11 months: the current month is left out.
  expect(chart.getByText('Average $22K')).toBeVisible()
})

test('each bar has its count inside, and a month without deals has none', async () => {
  await open()
  const counts = within(dealsChart()).getAllByText(/^\d+$/)
  expect(counts.map((count) => count.textContent)).toEqual(
    ['1', '2', '3', '1', '1', '4', '1', '5', '1', '2', '1'], // June is missing.
  )
})

test('pointing at a month in the revenue chart highlights it in both charts', async () => {
  await open()
  fireEvent.pointerMove(revenueChart(), { clientX: revenueX(8) + 10 })
  expect(revenueChart()).toContainElement(card())
  expect(card()).toHaveTextContent('Dec 2025')
  expect(card()).toHaveTextContent('$60,000')
  expect(card()).toHaveTextContent('5 deals won')
  expect(card()).toHaveTextContent('$55,000 more than Nov')
  for (const chart of [revenueChart(), dealsChart()]) {
    expect(within(chart).getByText('Dec')).toHaveClass('font-semibold')
    expect(within(chart).getByText('Nov')).not.toHaveClass('font-semibold')
  }
  expect(dealsChart().querySelectorAll('g[opacity="0.4"]')).toHaveLength(11)

  fireEvent.pointerLeave(revenueChart())
  expect(screen.queryByTestId('hover-card')).toBeNull()
  expect(dealsChart().querySelectorAll('g[opacity="0.4"]')).toHaveLength(0)
})

test('pointing at a month in the deals chart compares it with the month before', async () => {
  await open()
  const pointAt = (index: number) => fireEvent.pointerMove(dealsChart(), { clientX: dealsX(index) })

  pointAt(11)
  expect(dealsChart()).toContainElement(card())
  expect(card()).toHaveTextContent('Mar 2026, so far')
  expect(card()).toHaveTextContent('1 deal won')
  expect(card()).toHaveTextContent('$7,500 less than Feb')
  expect(revenueChart()).toHaveAttribute('aria-valuenow', '12')

  pointAt(4)
  expect(card()).toHaveTextContent('Same as Jul')
  pointAt(0)
  expect(card()).toHaveTextContent('Apr 2025')
  // Nothing is known about the month before the first.
  expect(card()).not.toHaveTextContent(/than|Same as/)

  fireEvent.pointerLeave(dealsChart())
  expect(screen.queryByTestId('hover-card')).toBeNull()
})

test('the revenue chart is read with the keyboard', async () => {
  await open()
  const chart = revenueChart()
  const reading = () => chart.getAttribute('aria-valuetext')
  expect(reading()).toBe('March 2026: $16,500, 1 deal won')

  await userEvent.click(document.body)
  chart.focus()
  await userEvent.keyboard('{ArrowLeft}')
  expect(card()).toHaveTextContent('Mar 2026, so far')
  await userEvent.keyboard('{ArrowLeft}')
  expect(reading()).toBe('February 2026: $24,000, 2 deals won')
  expect(card()).toHaveTextContent('$24,000')
  await userEvent.keyboard('{Home}')
  expect(reading()).toBe('April 2025: $10,000, 1 deal won')
  await userEvent.keyboard('{ArrowLeft}')
  expect(reading()).toBe('April 2025: $10,000, 1 deal won')
  await userEvent.keyboard('{ArrowRight}')
  expect(reading()).toBe('May 2025: $20,000, 2 deals won')
  await userEvent.keyboard('{End}{ArrowRight}')
  expect(reading()).toBe('March 2026: $16,500, 1 deal won')
})

test('Escape or leaving the revenue chart puts its card away', async () => {
  await open()
  const chart = revenueChart()
  const reading = () => chart.getAttribute('aria-valuetext')
  await userEvent.click(document.body)
  chart.focus()
  await userEvent.keyboard('{End}')
  expect(card()).toBeVisible()
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByTestId('hover-card')).toBeNull()
  await userEvent.keyboard('{ArrowRight}')
  expect(reading()).toBe('April 2025: $10,000, 1 deal won')
  await userEvent.tab()
  expect(screen.queryByTestId('hover-card')).toBeNull()
})

test('other keys are left to the browser', async () => {
  await open()
  expect(fireEvent.keyDown(revenueChart(), { key: 'PageDown' })).toBe(true)
  expect(fireEvent.keyDown(revenueChart(), { key: 'Home' })).toBe(false)
})

test('an empty database shows zeros, not blanks or broken figures', async () => {
  await open(NOTHING)
  expect(figure('Revenue won this month')).toHaveTextContent(/^\$0$/)
  expect(tile('Revenue won this month')).toHaveTextContent('$0 last month')
  expect(figure('Deals won this month')).toHaveTextContent(/^0$/)
  expect(tile('Open pipeline')).toHaveTextContent('0 open deals')
  expect(within(tile('Expected revenue')).getByText('0%')).toBeVisible()
  expect(screen.getByText('in 12 months')).toHaveTextContent('$0 in 12 months')
  expect(textVersion('Revenue won by month').every(([, amount]) => amount === '$0')).toBe(true)
  // There is no best month or average to mark.
  expect(screen.queryByText(/^Average/)).toBeNull()
  expect(within(dealsChart()).queryByText(/^\d+$/)).toBeNull()
  expect(document.body.innerHTML).not.toMatch(/NaN|Infinity|undefined/)
})

test('marking a follow-up done brings every figure up to date', async () => {
  const followUp = entry({ follow_up_date: '2026-03-13', description: 'Send the quote' })
  let done = false
  fakeServer(({ method }) => {
    if (method !== 'GET') {
      done = true
      return { body: { ...followUp, done } }
    }
    const before = dashboard({ follow_ups: [followUp], overdue_follow_ups: 1, late_deals: 0 })
    const after = dashboard({
      overdue_follow_ups: 0,
      late_deals: 0,
      open: { count: 9, value: 107_000, expected_cents: 3_150_050 },
    })
    return { body: done ? after : before }
  })
  show(<DashboardPage />)
  await userEvent.click(await screen.findByRole('button', { name: 'Mark done: Send the quote' }))
  await waitFor(() =>
    expect(screen.getByTestId('summary')).toHaveTextContent(
      'No overdue follow-ups and no late deals.',
    ),
  )
  await waitFor(() => expect(figure('Open pipeline')).toHaveTextContent(/^\$107,000$/))
  expect(screen.queryByRole('button', { name: 'Mark done: Send the quote' })).toBeNull()
})

test('a dashboard that cannot load says why, and can be tried again', async () => {
  let working = false
  const calls = fakeServer(() =>
    working ? { body: dashboard() } : { status: 500, body: { message: 'Something went wrong.' } },
  )
  show(<DashboardPage />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
  expect(screen.getByTestId('summary')).toBeEmptyDOMElement()

  working = true
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  await waitFor(() => expect(figure('Revenue won this month')).toHaveTextContent('$16,500'))
  expect(calls).toEqual([
    { method: 'GET', address: '/dashboard', body: undefined },
    { method: 'GET', address: '/dashboard', body: undefined },
  ])
})
