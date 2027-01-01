import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Dashboard } from '../../../api/types'
import { Funnel } from './Funnel'

const STAGES: Dashboard['funnel'] = [
  { stage: 'New', value: 200_000 },
  { stage: 'Qualified', value: 150_000 },
  { stage: 'Proposal', value: 120_000 },
  { stage: 'Negotiation', value: 90_000 },
  { stage: 'Won', value: 12_500 },
]

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1000)
})
afterEach(() => {
  vi.restoreAllMocks()
})

const stage = (name: string) => screen.getByTestId(`funnel-${name}`)
const rows = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => [...row.children].map((cell) => cell.textContent))

test('each stage shows its value, its share of New, and what moved on', () => {
  render(<Funnel stages={STAGES} dealsWon={1} />)
  const words = (name: string) =>
    [...stage(name).querySelectorAll('text')].map((text) => text.textContent)
  expect(words('New')).toEqual(['New', '$200K', '100%', '75% moved on'])
  expect(words('Proposal')).toEqual(['Proposal', '$120K', '60%', '75% moved on'])
  expect(words('Negotiation')).toEqual(['Negotiation', '$90K', '45%', '14% moved on'])
  expect(words('Won')).toEqual(['Won', '$13K', '6%', '1 deal won'])
  expect(rows()).toEqual([
    ['New', '$200,000', '100%', '75% moved on'],
    ['Qualified', '$150,000', '75%', '80% moved on'],
    ['Proposal', '$120,000', '60%', '75% moved on'],
    ['Negotiation', '$90,000', '45%', '14% moved on'],
    ['Won', '$12,500', '6%', '1 deal won'],
  ])
})

test('figures that do not fit inside a stage go above it, in the main text color', () => {
  render(<Funnel stages={STAGES} dealsWon={1} />)
  const inside = within(stage('Negotiation')).getByText('$90K')
  const above = within(stage('Won')).getByText('$13K')
  expect(Number(above.getAttribute('y'))).toBeLessThan(Number(inside.getAttribute('y')))
  expect(inside).toHaveClass('fill-white')
  expect(above).toHaveClass('fill-ink')
})

test("Won's figures, when they fit inside, take the color for text on its block", () => {
  const stages = STAGES.map((each) => (each.stage === 'Won' ? { ...each, value: 80_000 } : each))
  render(<Funnel stages={stages} dealsWon={4} />)
  expect(within(stage('Won')).getByText('$80K')).toHaveClass('fill-on-solid')
  expect(within(stage('New')).getByText('$200K')).toHaveClass('fill-midnight')
})

test('pointing at a stage fades the others and shows its exact figures', () => {
  render(<Funnel stages={STAGES} dealsWon={1} />)
  fireEvent.pointerMove(stage('Negotiation'), { clientX: 700, clientY: 100 })
  const card = screen.getByTestId('hover-card')
  expect(card).toHaveTextContent('Negotiation')
  expect(card).toHaveTextContent('$90,000')
  expect(card).toHaveTextContent('$12,500 moved on')
  expect(card).toHaveStyle({ left: '700px' })
  expect(stage('Negotiation')).toHaveAttribute('opacity', '1')
  expect(stage('New')).toHaveAttribute('opacity', '0.35')

  // Nothing comes after Won.
  fireEvent.pointerMove(stage('Won'), { clientX: 900, clientY: 100 })
  expect(screen.getByTestId('hover-card')).toHaveTextContent('$12,500')
  expect(screen.getByTestId('hover-card')).not.toHaveTextContent('moved on')

  fireEvent.pointerLeave(stage('Won').closest('div')!)
  expect(screen.queryByTestId('hover-card')).toBeNull()
  expect(stage('New')).toHaveAttribute('opacity', '1')
})

test('with no deals, shares are blank rather than made up', () => {
  render(<Funnel stages={STAGES.map((each) => ({ ...each, value: 0 }))} dealsWon={0} />)
  expect(rows()).toEqual([
    ['New', '$0', '', ''],
    ['Qualified', '$0', '', ''],
    ['Proposal', '$0', '', ''],
    ['Negotiation', '$0', '', ''],
    ['Won', '$0', '', '0 deals won'],
  ])
  expect(document.body.innerHTML).not.toMatch(/NaN|Infinity/)
})
