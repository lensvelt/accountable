import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { HoverCard } from './HoverCard'

test.each([
  ['in the middle', 300, '300px'],
  ['near the left edge', 5, '90px'],
  ['near the right edge', 595, '510px'],
])('the card stays within the chart when pointing %s', (_, x, left) => {
  render(
    <HoverCard x={x} y={100} within={600} title="Mar 2026" figure="$48,000">
      <span>3 deals won</span>
    </HoverCard>,
  )
  const card = screen.getByTestId('hover-card')
  expect(card).toHaveStyle({ left })
  expect(card).toHaveTextContent('Mar 2026$48,0003 deals won')
})
