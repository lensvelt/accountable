import type { Stage, Status } from '../api/types'
import type { Tone } from '../components/Label'

export const STAGES: Stage[] = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']
export const STATUSES: Status[] = ['Lead', 'Qualified', 'Customer']

/** Each stage's usual probability of close. The server has the same list, and its figures win. */
export const USUAL_PROBABILITY: Record<Stage, number> = {
  New: 10,
  Qualified: 25,
  Proposal: 50,
  Negotiation: 75,
  Won: 100,
  Lost: 0,
}

export const isClosed = (stage: Stage) => stage === 'Won' || stage === 'Lost'

export const STAGE_TONE: Record<Stage, Tone> = {
  New: 'sea',
  Qualified: 'marigold',
  Proposal: 'coral',
  Negotiation: 'cerulean',
  Won: 'midnight',
  Lost: 'gray',
}

export const STATUS_TONE: Record<Status, Tone> = {
  Lead: 'cerulean',
  Qualified: 'marigold',
  Customer: 'sea',
}

/** The color of a stage's shapes, as a CSS value. */
export const STAGE_COLOR: Record<Stage, string> = {
  New: 'var(--color-sea)',
  Qualified: 'var(--color-marigold)',
  Proposal: 'var(--color-coral)',
  Negotiation: 'var(--color-cerulean)',
  Won: 'var(--color-midnight)',
  Lost: 'var(--color-outline)',
}
