import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useDeals } from '../../../api/deals'
import type { Deal } from '../../../api/types'
import { Button } from '../../../components/Button'
import { DataTable, type Column } from '../../../components/DataTable'
import { Loaded } from '../../../components/Loaded'
import { Page } from '../../../components/Page'
import { formatDate, money } from '../../../lib/format'
import { STAGES } from '../../../lib/stages'
import { textLink } from '../shared/Details'
import { LateLabel, StageLabel } from '../shared/labels'
import { DealForm } from './DealForm'
import { DeleteDeal } from './DeleteDeal'

const COLUMNS: Column<Deal>[] = [
  {
    id: 'name',
    heading: 'Name',
    width: '20%',
    value: (row) => row.name,
    show: (row) => (
      <Link to={`/deals/${row.id}`} className={textLink}>
        {row.name}
      </Link>
    ),
  },
  {
    id: 'organization',
    heading: 'Organization',
    width: '18%',
    value: (row) => row.organization_name,
  },
  { id: 'contact', heading: 'Main contact', width: '14%', value: (row) => row.main_contact_name },
  {
    id: 'stage',
    heading: 'Stage',
    width: '11%',
    value: (row) => row.stage,
    sortBy: (row) => STAGES.indexOf(row.stage),
    show: (row) => <StageLabel stage={row.stage} />,
  },
  {
    id: 'value',
    heading: 'Value',
    width: '10%',
    value: (row) => row.value,
    show: (row) => money(row.value),
  },
  {
    id: 'probability',
    heading: 'Probability',
    width: '10%',
    value: (row) => row.probability,
    show: (row) => `${row.probability}%`,
  },
  {
    id: 'close_date',
    heading: 'Close date',
    width: '17%',
    // Days since 1970, so dates sort and line up as numbers and the search ignores them.
    value: (row) => (row.close_date ? Date.parse(row.close_date) / 86_400_000 : null),
    show: (row) => (
      <span className="inline-flex items-center gap-2">
        {row.late && <LateLabel />}
        <span className={row.late ? 'font-semibold text-raspberry-deep' : ''}>
          {formatDate(row.close_date)}
        </span>
      </span>
    ),
  },
]

export function DealsPage() {
  const deals = useDeals()
  const [form, setForm] = useState<{ deal?: Deal } | null>(null)
  const [deleting, setDeleting] = useState<Deal | null>(null)
  return (
    <Page title="Deals">
      <Loaded query={deals}>
        {(rows) => (
          <DataTable
            noun="deal"
            columns={COLUMNS}
            rows={rows}
            firstSortedBy="close_date"
            add={
              <Button onClick={() => setForm({})}>
                <Plus size={18} aria-hidden />
                Add deal
              </Button>
            }
            onEdit={(deal) => setForm({ deal })}
            onDelete={setDeleting}
          />
        )}
      </Loaded>
      {form && <DealForm {...form} onClose={() => setForm(null)} />}
      {deleting && <DeleteDeal record={deleting} onClose={() => setDeleting(null)} />}
    </Page>
  )
}
