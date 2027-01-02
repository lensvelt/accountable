import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { organization, show } from '../../../test-utils'
import { Details } from './Details'

test('says who added a record, and who last changed it once someone has', () => {
  // Late evening in UTC is already the next day in South Africa.
  const added = organization({ created_at: '2026-03-13T22:30:00Z', created_by_name: 'Dana Reyes' })
  const { unmount } = show(<Details rows={[['Industry', null]]} history={added} />)
  expect(screen.getByText(/^Added by/)).toHaveTextContent('Added by Dana Reyes, Mar 14, 2026')
  expect(screen.queryByText(/^Last changed by/)).toBeNull()
  unmount()

  const changed = { ...added, updated_at: '2026-03-16T09:00:00Z', updated_by_name: 'Sam Okoye' }
  show(<Details rows={[]} history={changed} />)
  expect(screen.getByText(/^Added by/)).toHaveTextContent('Added by Dana Reyes, Mar 14, 2026')
  expect(screen.getByText(/^Last changed by/)).toHaveTextContent(
    'Last changed by Sam Okoye, Mar 16, 2026',
  )
})
