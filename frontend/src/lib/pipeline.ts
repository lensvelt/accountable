import type { Card, Pipeline, PipelineColumn, Stage, Totals } from '../api/types'
import { isClosed, USUAL_PROBABILITY } from './stages'

// What the server will do with a move, worked out here too so the board changes at once.
// Both are tested with the same examples, and the server's figures win.

export function totals(cards: Card[]): Totals {
  return {
    count: cards.length,
    value: cards.reduce((sum, card) => sum + card.value, 0),
    // Whole dollars times a whole percentage is an exact number of cents.
    expected_cents: cards.reduce((sum, card) => sum + card.value * card.probability, 0),
  }
}

/** The card as it will be in another stage. */
function inStage(card: Card, stage: Stage, today: string): Card {
  if (card.stage === stage) return card
  let { close_date } = card
  if (isClosed(stage)) close_date = today
  else if (isClosed(card.stage)) close_date = null
  const late = !isClosed(stage) && close_date !== null && close_date < today
  return { ...card, stage, probability: USUAL_PROBABILITY[stage], close_date, late }
}

export type Move = { id: number; stage: Stage; place: number }

const others = (pipeline: Pipeline, { id, stage }: Omit<Move, 'place'>) =>
  pipeline.columns
    .find((column) => column.stage === stage)!
    .deals.map((card) => card.id)
    .filter((each) => each !== id)

/** The cards a move puts its card below, nearest first. */
export const cardsAbove = (pipeline: Pipeline, move: Move): number[] =>
  others(pipeline, move).slice(0, move.place).reverse()

/** The place below the nearest of those cards that is in the column, or the top if none is. */
export function placeBelow(pipeline: Pipeline, move: Move, above: number[]): number {
  const order = others(pipeline, move)
  const nearest = above.find((id) => order.includes(id))
  return nearest === undefined ? 0 : order.indexOf(nearest) + 1
}

/** `place` counts from 0 at the top, after the card has been lifted out. */
export function moveCard(pipeline: Pipeline, { id, stage, place }: Move, today: string): Pipeline {
  const from = pipeline.columns.find(({ deals }) => deals.some((card) => card.id === id))
  const card = from?.deals.find((each) => each.id === id)
  if (!from || !card) return pipeline

  const change = (column: PipelineColumn): PipelineColumn => {
    // An unchanged column stays the same object, so its cards aren't drawn again.
    if (column !== from && column.stage !== stage) return column
    const deals = column.deals.filter((each) => each.id !== id)
    if (column.stage === stage) deals.splice(place, 0, inStage(card, stage, today))
    return { ...column, ...totals(deals), deals }
  }
  const columns = pipeline.columns.map(change)
  const open = columns.filter((column) => !isClosed(column.stage)).flatMap(({ deals }) => deals)
  return { columns, open: totals(open) }
}
