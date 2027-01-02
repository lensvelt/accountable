import { Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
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

/** Names give up width to the figures, so they can take the two lines a row has room for. */
const TwoLines = ({ children }: { children: ReactNode }) => (
  <span className="line-clamp-2 leading-tight wrap-break-word whitespace-normal">{children}</span>
)

// The stage, figures and date are as wide as the longest each can be, so they are never cut off.
const COLUMNS: Column<Deal>[] = [
  {
    id: 'name',
    heading: 'Name',
    width: '15%',
    value: (row) => row.name,
    show: (row) => (
      <TwoLines>
        <Link to={`/deals/${row.id}`} className={textLink}>
          {row.name}
        </Link>
      </TwoLines>
    ),
  },
  {
    id: 'organization',
    heading: 'Organization',
    width: '13%',
    value: (row) => row.organization_name,
    show: (row) => <TwoLines>{row.organization_name}</TwoLines>,
  },
  {
    id: 'contact',
    heading: 'Main contact',
    width: '11%',
    value: (row) => row.main_contact_name,
    show: (row) => <TwoLines>{row.main_contact_name}</TwoLines>,
  },
  {
    id: 'stage',
    heading: 'Stage',
    width: '108px',
    value: (row) => row.stage,
    sortBy: (row) => STAGES.indexOf(row.stage),
    show: (row) => <StageLabel stage={row.stage} />,
  },
  {
    id: 'value',
    heading: 'Value',
    width: '128px',
    value: (row) => row.value,
    show: (row) => money(row.value),
  },
  {
    id: 'probability',
    heading: 'Probability',
    width: '104px',
    value: (row) => row.probability,
    show: (row) => `${row.probability}%`,
  },
  {
    id: 'close_date',
    heading: 'Close date',
    width: '178px',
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
