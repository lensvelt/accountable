import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { STAGES } from '../lib/stages'
import { show } from '../test-utils'
import { DataTable, type Column } from './DataTable'

type Row = { id: number; name: string; town: string | null; stage: string; value: number | null }

const ROWS: Row[] = [
  { id: 1, name: 'beta', town: 'Leeds', stage: 'Won', value: 30 },
  { id: 2, name: 'Alpha', town: null, stage: 'New', value: null },
  { id: 3, name: 'Gamma', town: 'York', stage: 'Negotiation', value: 200 },
  { id: 4, name: 'Delta', town: 'bath', stage: 'Lost', value: 4 },
]

const COLUMNS: Column<Row>[] = [
  { id: 'name', heading: 'Name', width: '25%', value: (row) => row.name },
  { id: 'town', heading: 'Town', width: '25%', value: (row) => row.town },
  {
    id: 'stage',
    heading: 'Stage',
    width: '25%',
    value: (row) => row.stage,
    sortBy: (row) => STAGES.findIndex((stage) => stage === row.stage),
  },
  { id: 'value', heading: 'Value', width: '25%', value: (row) => row.value },
]

const onEdit = vi.fn()
const onDelete = vi.fn()

const showTable = (rows = ROWS, address = '/', filter?: 'won') =>
  show(
    <DataTable<Row>
      noun="place"
      columns={COLUMNS}
      rows={rows}
      firstSortedBy="name"
      add={<button>Add place</button>}
      onEdit={onEdit}
      onDelete={onDelete}
      filter={
        filter && {
          control: null,
          active: true,
          matches: (row) => row.stage === 'Won',
          names: ['status'],
        }
      }
    />,
    address,
  )

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent)

const heading = (name: string) => screen.getByRole('columnheader', { name })

test.each([
  ['ALPHA', ['Alpha']],
  ['yor', ['Gamma']],
  ['negot', ['Gamma']],
  ['a', ['Alpha', 'beta', 'Delta', 'Gamma']],
  [' leeds ', ['beta']],
])('searching for %j looks in every text column', async (text, found) => {
  showTable()
  await userEvent.type(screen.getByRole('searchbox'), text)
  await waitFor(() => expect(names()).toEqual(found))
  expect(screen.getByRole('status')).toHaveTextContent(`${found.length} of 4 places`)
})

test('the search stays in the address, and comes back from it', async () => {
  const { router } = showTable()
  await userEvent.type(screen.getByRole('searchbox'), 'york')
  await waitFor(() => expect(router.state.location.search).toBe('?q=york'))
  expect(screen.getByRole('searchbox')).toHaveValue('york')
})

test('Back returns to a search after the table was opened afresh', async () => {
  const { router } = showTable()
  await userEvent.type(screen.getByRole('searchbox'), 'york')
  await waitFor(() => expect(router.state.location.search).toBe('?q=york'))
  await act(() => router.navigate('/'))
  await waitFor(() => expect(names()).toHaveLength(4))
  await act(() => router.navigate(-1))
  await waitFor(() => expect(names()).toEqual(['Gamma']))
  expect(screen.getByRole('searchbox')).toHaveValue('york')
})

test('a saved address opens the same view', () => {
  showTable(ROWS, '/?q=a&sort=value&order=desc')
  expect(screen.getByRole('searchbox')).toHaveValue('a')
  expect(names()).toEqual(['Gamma', 'beta', 'Delta', 'Alpha'])
})

test('starts sorted, ignoring case, and a second click reverses it', async () => {
  showTable()
  expect(names()).toEqual(['Alpha', 'beta', 'Delta', 'Gamma'])
  expect(heading('Name')).toHaveAttribute('aria-sort', 'ascending')
  await userEvent.click(screen.getByRole('button', { name: 'Name' }))
  await waitFor(() => expect(names()).toEqual(['Gamma', 'Delta', 'beta', 'Alpha']))
  expect(heading('Name')).toHaveAttribute('aria-sort', 'descending')
})

test('numbers sort as numbers, and blanks are last both ways', async () => {
  showTable()
  await userEvent.click(screen.getByRole('button', { name: 'Value' }))
  await waitFor(() => expect(names()).toEqual(['Delta', 'beta', 'Gamma', 'Alpha']))
  await userEvent.click(screen.getByRole('button', { name: 'Value' }))
  await waitFor(() => expect(names()).toEqual(['Gamma', 'beta', 'Delta', 'Alpha']))

  await userEvent.click(screen.getByRole('button', { name: 'Town' }))
  await waitFor(() => expect(names()).toEqual(['Delta', 'beta', 'Gamma', 'Alpha']))
  await userEvent.click(screen.getByRole('button', { name: 'Town' }))
  await waitFor(() => expect(names()).toEqual(['Gamma', 'beta', 'Delta', 'Alpha']))
})

test('stages sort in pipeline order', async () => {
  showTable()
  await userEvent.click(screen.getByRole('button', { name: 'Stage' }))
  await waitFor(() => expect(names()).toEqual(['Alpha', 'Gamma', 'beta', 'Delta']))
})

test('counts everything when nothing is narrowed', () => {
  showTable()
  expect(screen.getByRole('status')).toHaveTextContent(/^4 places$/)
})

test('the filter works together with the search', async () => {
  showTable(ROWS, '/', 'won')
  expect(names()).toEqual(['beta'])
  expect(screen.getByRole('status')).toHaveTextContent('1 of 4 places')
  await userEvent.type(screen.getByRole('searchbox'), 'york')
  expect(await screen.findByText('No places match.')).toBeVisible()
})

test('nothing found offers to clear the search', async () => {
  showTable(ROWS, '/?q=nowhere')
  expect(screen.getByText('No places match.')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Clear search' }))
  await waitFor(() => expect(names()).toHaveLength(4))
  expect(screen.getByRole('searchbox')).toHaveValue('')
})

test('an empty list says what to do next', () => {
  showTable([])
  expect(screen.getByText('No places yet. Add the first one to get started.')).toBeVisible()
})

test('each row has Edit and Delete', async () => {
  showTable()
  await userEvent.click(screen.getByRole('button', { name: 'Edit Gamma' }))
  expect(onEdit).toHaveBeenCalledWith(ROWS[2])
  await userEvent.click(screen.getByRole('button', { name: 'Delete beta' }))
  expect(onDelete).toHaveBeenCalledWith(ROWS[0])
})
