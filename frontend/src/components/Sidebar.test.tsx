import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { Sidebar } from './Sidebar'

function activeSections(address: string) {
  render(
    <MemoryRouter initialEntries={[address]}>
      <Sidebar />
    </MemoryRouter>,
  )
  return screen
    .getAllByRole('link')
    .filter((link) => link.getAttribute('aria-current') === 'page')
    .map((link) => link.textContent)
}

test('lists the five sections in order', () => {
  activeSections('/')
  expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
    'Dashboard',
    'Organizations',
    'Contacts',
    'Deals',
    'Pipeline',
  ])
})

test('marks only the open section', () => {
  expect(activeSections('/')).toEqual(['Dashboard'])
})

test("keeps the section marked on a record's page", () => {
  expect(activeSections('/deals/12')).toEqual(['Deals'])
})
