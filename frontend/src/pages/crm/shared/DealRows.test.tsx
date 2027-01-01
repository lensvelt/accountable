import { screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { deal, show } from '../../../test-utils'
import { DealRows } from './DealRows'

const LATE = deal({
  id: 7,
  stage: 'Proposal',
  value: 48_000,
  close_date: '2026-03-14',
  late: true,
})
const UNDATED = deal({ id: 8, name: 'Lab audit', organization_id: null, organization_name: null })

test('each deal links to its page and shows its value, stage and date', () => {
  show(<DealRows deals={[LATE, UNDATED]} />)
  const [late, undated] = screen.getAllByRole('listitem')
  const link = within(late).getByRole('link', { name: 'Warehouse refit' })
  expect(link).toHaveAttribute('href', '/deals/7')
  for (const text of ['$48,000', 'Proposal', 'Late', 'Mar 14, 2026']) {
    expect(within(late).getByText(text)).toBeVisible()
  }
  expect(within(undated).getByRole('link')).toHaveAttribute('href', '/deals/8')
  expect(within(undated).queryByText('Late')).toBeNull()
})

test('organizations are named only when asked for', () => {
  const { unmount } = show(<DealRows deals={[LATE]} />)
  expect(screen.queryByText('Northwind Supply')).toBeNull()
  unmount()
  show(<DealRows deals={[LATE, UNDATED]} showOrganization />)
  const [named, withoutOne] = screen.getAllByRole('listitem')
  expect(named).toHaveTextContent('Northwind Supply')
  // An unknown organization and date leave nothing behind, not even a placeholder.
  expect(withoutOne).toHaveTextContent(/^Lab audit\$1,000New$/)
})
