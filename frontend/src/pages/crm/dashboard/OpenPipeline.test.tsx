import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Dashboard } from '../../../api/types'
import { OpenPipeline } from './OpenPipeline'

const STAGES: Dashboard['open_stages'] = [
  { stage: 'New', count: 3, value: 80_000, expected_cents: 800_000 },
  { stage: 'Qualified', count: 1, value: 40_000, expected_cents: 1_000_050 },
  { stage: 'Proposal', count: 2, value: 1_250_000, expected_cents: 62_500_000 },
  { stage: 'Negotiation', count: 0, value: 0, expected_cents: 0 },
]

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(400)
})
afterEach(() => {
  vi.restoreAllMocks()
})

const stage = (name: string) => screen.getByTestId(`open-${name}`)
const rows = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => [...row.children].map((cell) => cell.textContent))

/** The full bar's width, and how much of it is solid. */
function bar(name: string) {
  const full = stage(name).lastElementChild as HTMLElement
  const solid = full.firstElementChild as HTMLElement
  return [full.style.width, solid.style.width]
}

test('each stage shows its deals, its value and how much of it is expected', () => {
  render(<OpenPipeline stages={STAGES} />)
  expect(stage('New')).toHaveTextContent('New 3 deals$8K of $80K')
  expect(stage('Qualified')).toHaveTextContent('Qualified 1 deal$10K of $40K')
  expect(stage('Proposal')).toHaveTextContent('Proposal 2 deals$625K of $1.25M')
  expect(stage('Negotiation')).toHaveTextContent('Negotiation 0 deals$0 of $0')
  expect(rows()).toEqual([
    ['New', '3', '$80,000', '$8,000'],
    ['Qualified', '1', '$40,000', '$10,001'],
    ['Proposal', '2', '$1,250,000', '$625,000'],
    ['Negotiation', '0', '$0', '$0'],
  ])
})

test('bars are in proportion to the largest stage, and the solid part to what is expected', () => {
  render(<OpenPipeline stages={STAGES} />)
  expect(bar('New')).toEqual(['6.4%', '10%'])
  expect(bar('Proposal')).toEqual(['100%', '50%'])
  expect(bar('Negotiation')).toEqual(['0%', '0%'])
})

test('pointing at a stage fades the others and shows its exact figures', () => {
  render(<OpenPipeline stages={STAGES} />)
  fireEvent.pointerMove(stage('Qualified'), { clientX: 200, clientY: 60 })
  const card = screen.getByTestId('hover-card')
  expect(card).toHaveTextContent('Qualified, 1 open deal')
  expect(card).toHaveTextContent('$10,001')
  expect(card).toHaveTextContent('expected of $40,000')
  expect(stage('Qualified')).not.toHaveClass('opacity-35')
  expect(stage('New')).toHaveClass('opacity-35')

  fireEvent.pointerLeave(stage('Qualified').parentElement!)
  expect(screen.queryByTestId('hover-card')).toBeNull()
  expect(stage('New')).not.toHaveClass('opacity-35')
})
