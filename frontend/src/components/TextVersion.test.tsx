import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { TextVersion } from './TextVersion'

test('a screen reader can find each figure by its row and column', () => {
  render(
    <TextVersion
      caption="Open pipeline"
      headings={['Stage', 'Deals', 'Value']}
      rows={[
        ['New', '2', '$5,000'],
        ['Qualified', '2', ''],
      ]}
    />,
  )
  expect(screen.getByRole('table', { name: 'Open pipeline' })).toBeInTheDocument()
  const names = (role: 'columnheader' | 'rowheader' | 'cell') =>
    screen.getAllByRole(role).map((cell) => cell.textContent)
  expect(names('columnheader')).toEqual(['Stage', 'Deals', 'Value'])
  expect(names('rowheader')).toEqual(['New', 'Qualified'])
  expect(names('cell')).toEqual(['2', '$5,000', '2', ''])
})
