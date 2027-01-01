import { expect, test } from 'vitest'
import type { Card, Pipeline, Stage } from '../api/types'
import { moveCard, totals } from './pipeline'
import { STAGES, USUAL_PROBABILITY } from './stages'

// The same moves and totals as backend/tests/test_pipeline.py and test_deal_rules.py.

const TODAY = '2026-03-15'

const card = (id: number, stage: Stage, fields: Partial<Card> = {}): Card => ({
  id,
  name: String.fromCharCode(64 + id),
  organization_name: 'Northwind Supply',
  stage,
  value: 1000,
  probability: USUAL_PROBABILITY[stage],
  close_date: null,
  late: false,
  ...fields,
})

function board(...cards: Card[]): Pipeline {
  const columns = STAGES.map((stage) => {
    const deals = cards.filter((each) => each.stage === stage)
    return { stage, ...totals(deals), deals }
  })
  const open = cards.filter((each) => each.stage !== 'Won' && each.stage !== 'Lost')
  return { columns, open: totals(open) }
}

const column = (pipeline: Pipeline, stage: Stage) =>
  pipeline.columns.find((each) => each.stage === stage)!
const names = (pipeline: Pipeline, stage: Stage) =>
  column(pipeline, stage)
    .deals.map(({ name }) => name)
    .join('')

const FOUR = [card(1, 'New'), card(2, 'New'), card(3, 'New'), card(4, 'New')]

test.each([
  [0, 'BACD'],
  [1, 'ABCD'],
  [2, 'ACBD'],
  [3, 'ACDB'],
  [99, 'ACDB'],
])('moving within a column to place %i', (place, order) => {
  const start = board(...FOUR.map((each) => ({ ...each, probability: 35 })))
  const moved = moveCard(start, { id: 2, stage: 'New', place }, TODAY)
  expect(names(moved, 'New')).toBe(order)
  expect(column(moved, 'New').deals.every(({ probability }) => probability === 35)).toBe(true)
  expect(moved.open).toEqual(start.open)
})

test.each([
  [0, 'BXY'],
  [1, 'XBY'],
  [2, 'XYB'],
])('moving to another column at place %i', (place, order) => {
  const start = board(...FOUR, card(24, 'Proposal'), card(25, 'Proposal'))
  const moved = moveCard(start, { id: 2, stage: 'Proposal', place }, TODAY)
  expect(names(moved, 'Proposal')).toBe(order)
  expect(names(moved, 'New')).toBe('ACD')
})

test('moving to an empty column', () => {
  expect(names(moveCard(board(...FOUR), { id: 3, stage: 'Lost', place: 5 }, TODAY), 'Lost')).toBe(
    'C',
  )
})

test.each(STAGES.flatMap((from) => STAGES.filter((to) => to !== from).map((to) => [from, to])))(
  '%s to %s changes the probability and close date as the server does',
  (from, to) => {
    const closed = (stage: Stage) => stage === 'Won' || stage === 'Lost'
    const close_date = closed(from) ? '2026-02-10' : '2026-03-14'
    const start = board(card(1, from, { close_date, probability: 33, late: !closed(from) }))
    const [moved] = column(moveCard(start, { id: 1, stage: to, place: 0 }, TODAY), to).deals
    expect(moved.stage).toBe(to)
    expect(moved.probability).toBe(USUAL_PROBABILITY[to])
    expect(moved.close_date).toBe(closed(to) ? TODAY : closed(from) ? null : close_date)
    expect(moved.late).toBe(!closed(to) && !closed(from))
  },
)

test('totals, with the open stages apart', () => {
  const start = board(
    card(1, 'New', { value: 101, probability: 33 }),
    card(2, 'Negotiation', { value: 10_000, probability: 80 }),
    card(3, 'Won', { value: 5_000 }),
    card(4, 'Lost', { value: 7_000 }),
  )
  expect(column(start, 'New')).toMatchObject({ count: 1, value: 101, expected_cents: 3_333 })
  expect(start.open).toEqual({ count: 2, value: 10_101, expected_cents: 803_333 })

  const won = moveCard(start, { id: 2, stage: 'Won', place: 0 }, TODAY)
  expect(won.open).toEqual({ count: 1, value: 101, expected_cents: 3_333 })
  expect(column(won, 'Won')).toMatchObject({ count: 2, value: 15_000, expected_cents: 1_500_000 })
  expect(column(won, 'Negotiation')).toMatchObject({ count: 0, value: 0, expected_cents: 0 })
})

test('columns that did not change stay the same, so they are not drawn again', () => {
  const start = board(...FOUR)
  const moved = moveCard(start, { id: 1, stage: 'Won', place: 0 }, TODAY)
  expect(column(moved, 'Lost')).toBe(column(start, 'Lost'))
})

test('a card that has gone changes nothing', () => {
  const start = board(...FOUR)
  expect(moveCard(start, { id: 99, stage: 'Won', place: 0 }, TODAY)).toBe(start)
})
