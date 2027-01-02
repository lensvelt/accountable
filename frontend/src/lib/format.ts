// Money, dates and counts as the spec writes them. Blanks stay blank.

const LOCALE = 'en-US'

/** $48,000 */
export const money = (dollars: number) => `$${Math.round(dollars).toLocaleString(LOCALE)}`

/** Expected revenue is added up in exact cents, and rounded only here. */
export const moneyFromCents = (cents: number) => money(cents / 100)

/** $48K or $1.2M, where space is short. */
export function shortMoney(dollars: number): string {
  if (dollars < 1000) return money(dollars)
  // One decimal place while it makes a real difference, such as $2.4K.
  const thousands = Number((dollars / 1000).toFixed(dollars < 10_000 ? 1 : 0))
  if (thousands < 1000) return `$${thousands}K`
  return `$${Number((dollars / 1_000_000).toFixed(2))}M`
}

/** "1 deal", "3 deals", "2,000 deals" */
export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString(LOCALE)} ${count === 1 ? one : many}`

// Everyone sees South African time, wherever they are. It is two hours ahead of UTC all year.
const SOUTH_AFRICA = '+02:00'
const AHEAD_MS = 2 * 60 * 60 * 1000

/** The date and time on a clock in South Africa, such as 2026-03-14T09:40. */
const southAfricanClock = (moment: Date) =>
  new Date(moment.getTime() + AHEAD_MS).toISOString().slice(0, 16)

/** The date in South Africa at a moment, such as 2026-03-14. */
export const isoDate = (moment: Date) => southAfricanClock(moment).slice(0, 10)

export const today = () => isoDate(new Date())

// A plain date has no time zone, so it is read and written in UTC to stop it slipping a day.
const fromPlainDate = (date: string) => new Date(`${date}T00:00:00Z`)

const inUtc = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: 'UTC' })
const fullDate = inUtc({ month: 'short', day: 'numeric', year: 'numeric' })
const shortDate = inUtc({ month: 'short', day: 'numeric' })
const longMonth = inUtc({ month: 'long', year: 'numeric' })
const month = inUtc({ month: 'short' })
const time = inUtc({ hour: 'numeric', minute: '2-digit' })

/** Mar 14, 2026 */
export const formatDate = (date: string | null) =>
  date ? fullDate.format(fromPlainDate(date)) : ''

/** March 2026 */
export const formatLongMonth = (date: string) => longMonth.format(fromPlainDate(date))

/** Mar */
export const formatMonth = (date: string) => month.format(fromPlainDate(date))

// Some versions put a narrow space before AM, which the brand's number font doesn't have.
const formatTime = (moment: Date) =>
  time.format(new Date(`${southAfricanClock(moment)}Z`)).replace(/\s/g, ' ')

/** The day a moment fell on: Mar 14, 2026 */
export const formatMomentsDate = (moment: string) => formatDate(isoDate(new Date(moment)))

/** Mar 14, 2026, 9:40 AM */
export function formatMoment(moment: string): string {
  const date = new Date(moment)
  return `${formatDate(isoDate(date))}, ${formatTime(date)}`
}

/** The time if it was today, otherwise the day, with the year only if it isn't this one. */
export function formatRecent(moment: string, now = today()): string {
  const date = new Date(moment)
  const day = isoDate(date)
  if (day === now) return formatTime(date)
  return formatDay(day, now)
}

const formatDay = (day: string, now: string) =>
  day.slice(0, 4) === now.slice(0, 4) ? shortDate.format(fromPlainDate(day)) : formatDate(day)

/** "3 days overdue", "Today", "Tomorrow" or "Mar 19" */
export function formatDue(date: string, now = today()): string {
  const days = Math.round(
    (fromPlainDate(date).getTime() - fromPlainDate(now).getTime()) / 86_400_000,
  )
  if (days < 0) return `${plural(-days, 'day')} overdue`
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return formatDay(date, now)
}

/** A moment as a date and time box needs it, in South African time. */
export const toTimeBox = southAfricanClock

export const fromTimeBox = (typed: string) =>
  typed ? new Date(`${typed}${SOUTH_AFRICA}`).toISOString() : null

/** What was typed as a number, or the text itself if it isn't one. */
export function readNumber(typed: string): number | string | null {
  const text = typed.replace(/[$,%\s]/g, '')
  if (text === '') return typed.trim() === '' ? null : typed
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : typed
}
