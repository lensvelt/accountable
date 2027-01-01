import { describe, expect, test } from 'vitest'
import {
  formatDate,
  formatDue,
  formatLongMonth,
  formatMoment,
  formatMonth,
  formatRecent,
  fromLocalInput,
  isoDate,
  money,
  moneyFromCents,
  plural,
  readNumber,
  shortMoney,
  toLocalInput,
} from './format'

test.each([
  [0, '$0'],
  [48_000, '$48,000'],
  [999_999_999, '$999,999,999'],
])('full money: %s', (dollars, text) => expect(money(dollars)).toBe(text))

test.each([
  [0, '$0'],
  [49, '$0'],
  [50, '$1'],
  [3_333, '$33'],
  [67_522_000, '$675,220'],
])('%s cents is rounded only when shown', (cents, text) => expect(moneyFromCents(cents)).toBe(text))

test.each([
  [0, '$0'],
  [950, '$950'],
  [1000, '$1K'],
  [1500, '$1.5K'],
  [2400, '$2.4K'],
  [9960, '$10K'],
  [48_000, '$48K'],
  [999_499, '$999K'],
  [999_500, '$1M'],
  [1_200_000, '$1.2M'],
  [2_640_000, '$2.64M'],
  [999_999_999, '$1000M'],
])('short money: %s', (dollars, text) => expect(shortMoney(dollars)).toBe(text))

test('counts', () => {
  expect(plural(1, 'deal')).toBe('1 deal')
  expect(plural(0, 'deal')).toBe('0 deals')
  expect(plural(2000, 'activity', 'activities')).toBe('2,000 activities')
})

describe('dates', () => {
  test('are written one way, and blanks stay blank', () => {
    expect(formatDate('2026-03-14')).toBe('Mar 14, 2026')
    expect(formatDate('2028-02-29')).toBe('Feb 29, 2028')
    expect(formatDate(null)).toBe('')
    expect(formatMonth('2026-03-01')).toBe('Mar')
    expect(formatLongMonth('2026-03-01')).toBe('March 2026')
  })

  test.each([
    ['2026-03-12', '3 days overdue'],
    ['2026-03-14', '1 day overdue'],
    ['2026-03-15', 'Today'],
    ['2026-03-16', 'Tomorrow'],
    ['2026-03-20', 'Mar 20'],
    ['2027-01-04', 'Jan 4, 2027'],
  ])('due %s', (date, text) => expect(formatDue(date, '2026-03-15')).toBe(text))

  test('due dates across a clock change and a year end', () => {
    expect(formatDue('2026-03-09', '2026-03-07')).toBe('Mar 9')
    expect(formatDue('2027-01-01', '2026-12-31')).toBe('Tomorrow')
  })

  test('moments use this computer’s own time', () => {
    const moment = new Date(2026, 2, 14, 9, 40).toISOString()
    expect(formatMoment(moment)).toBe('Mar 14, 2026, 9:40 AM')
    expect(formatRecent(moment, '2026-03-14')).toBe('9:40 AM')
    expect(formatRecent(moment, '2026-03-15')).toBe('Mar 14')
    expect(formatRecent(moment, '2027-01-01')).toBe('Mar 14, 2026')
    expect(isoDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31')
  })

  test('a date and time box gives back the moment it was given', () => {
    const moment = new Date(2026, 2, 14, 9, 5)
    expect(toLocalInput(moment)).toBe('2026-03-14T09:05')
    expect(fromLocalInput('2026-03-14T09:05')).toBe(moment.toISOString())
    expect(fromLocalInput('')).toBeNull()
  })
})

test.each([
  ['48000', 48_000],
  [' $48,000 ', 48_000],
  ['10.5', 10.5],
  ['75%', 75],
  ['', null],
  ['  ', null],
  ['lots', 'lots'],
  ['-5', '-5'],
  ['$', '$'],
])('reading %j as a number', (typed, value) => expect(readNumber(typed)).toBe(value))
