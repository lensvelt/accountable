import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { DealForm } from '../pages/crm/deals/DealForm'
import { contact, fakeServer, organization, show } from '../test-utils'
import { RecordPicker, type OptionGroup } from './RecordPicker'

const GROUPS: OptionGroup[] = [
  {
    options: [
      { id: 1, name: 'Northwind', detail: 'northwind.example.com' },
      { id: 2, name: 'Northwind', detail: 'nw-freight.example.com' },
      { id: 3, name: 'Acme', detail: null },
    ],
  },
]

const names = () => screen.getAllByRole('option').map((option) => option.textContent)

function open(value: number | null = null, groups = GROUPS) {
  const onChange = vi.fn()
  render(
    <RecordPicker
      label="Organization"
      noun="organization"
      groups={groups}
      value={value}
      onChange={onChange}
    />,
  )
  return onChange
}

test('search finds the right record, by name or by what tells it apart', async () => {
  const onChange = open()
  await userEvent.click(screen.getByRole('combobox', { name: 'Organization' }))
  expect(names()).toEqual([
    'Northwindnorthwind.example.com',
    'Northwindnw-freight.example.com',
    'Acme',
  ])
  await userEvent.type(screen.getByPlaceholderText('Search organizations'), 'FREIGHT{Enter}')
  expect(onChange).toHaveBeenCalledWith(2)
})

test('the box points to its list while open', async () => {
  open()
  const box = screen.getByRole('combobox', { name: 'Organization' })
  expect(box).not.toHaveAttribute('aria-controls')
  await userEvent.click(box)
  const list = screen.getByRole('dialog', { name: 'Choose organization' })
  expect(box).toHaveAttribute('aria-controls', list.id)
})

test('says when nothing matches', async () => {
  open()
  await userEvent.click(screen.getByRole('combobox', { name: 'Organization' }))
  await userEvent.type(screen.getByPlaceholderText('Search organizations'), 'zzz')
  expect(screen.getByText('No organizations match.')).toBeVisible()
})

test('can be cleared', async () => {
  const onChange = open(3)
  expect(screen.getByRole('combobox', { name: 'Organization' })).toHaveTextContent('Acme')
  await userEvent.click(screen.getByRole('button', { name: 'Clear organization' }))
  expect(onChange).toHaveBeenCalledWith(null)
})

test('a long list shows the first 50 and says how many are left', async () => {
  const options = Array.from({ length: 2000 }, (_, n) => ({
    id: n + 1,
    name: `Record ${n}`,
    detail: null,
  }))
  open(null, [{ options }])
  await userEvent.click(screen.getByRole('combobox', { name: 'Organization' }))
  expect(names()).toHaveLength(50)
  expect(screen.getByText('1,950 more. Type to narrow the list.')).toBeVisible()
})

test("a deal's contacts start with those at its organization", async () => {
  const organizations = [organization(), organization({ id: 2, name: 'Acme' })]
  const contacts = [
    contact({ id: 1, name: 'Aiden', organization_id: 2, organization_name: 'Acme' }),
    contact({ id: 2, name: 'Zoe', organization_id: 1, organization_name: 'Northwind Supply' }),
  ]
  fakeServer(({ address }) => ({ body: address === '/contacts' ? contacts : organizations }))
  show(<DealForm start={{ organization_id: 1 }} onClose={() => {}} />)
  expect(await screen.findByText('Northwind Supply')).toBeVisible()
  await userEvent.click(screen.getByRole('combobox', { name: 'Main contact' }))
  expect(names()).toEqual(['ZoeNorthwind Supply', 'AidenAcme'])
  expect(screen.getByText('At Northwind Supply')).toBeVisible()
})
