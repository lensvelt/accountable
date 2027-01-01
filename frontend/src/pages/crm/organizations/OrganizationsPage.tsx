import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useOrganizations } from '../../../api/organizations'
import type { Organization } from '../../../api/types'
import { Button } from '../../../components/Button'
import { DataTable, type Column } from '../../../components/DataTable'
import { Loaded } from '../../../components/Loaded'
import { Page } from '../../../components/Page'
import { money } from '../../../lib/format'
import { textLink } from '../shared/Details'
import { DeleteOrganization } from './DeleteOrganization'
import { OrganizationForm } from './OrganizationForm'

const COLUMNS: Column<Organization>[] = [
  {
    id: 'name',
    heading: 'Name',
    width: '24%',
    value: (row) => row.name,
    show: (row) => (
      <Link to={`/organizations/${row.id}`} className={textLink}>
        {row.name}
      </Link>
    ),
  },
  { id: 'industry', heading: 'Industry', width: '16%', value: (row) => row.industry },
  {
    id: 'website',
    heading: 'Website',
    width: '24%',
    value: (row) => row.website?.replace(/^https?:\/\//i, '') ?? null,
  },
  { id: 'contacts', heading: 'Contacts', width: '10%', value: (row) => row.contact_count },
  { id: 'open_deals', heading: 'Open deals', width: '11%', value: (row) => row.open_deal_count },
  {
    id: 'open_value',
    heading: 'Open value',
    width: '15%',
    value: (row) => row.open_value,
    show: (row) => money(row.open_value),
  },
]

export function OrganizationsPage() {
  const organizations = useOrganizations()
  const [form, setForm] = useState<{ organization?: Organization } | null>(null)
  const [deleting, setDeleting] = useState<Organization | null>(null)
  return (
    <Page title="Organizations">
      <Loaded query={organizations}>
        {(rows) => (
          <DataTable
            noun="organization"
            columns={COLUMNS}
            rows={rows}
            firstSortedBy="name"
            add={
              <Button onClick={() => setForm({})}>
                <Plus size={18} aria-hidden />
                Add organization
              </Button>
            }
            onEdit={(organization) => setForm({ organization })}
            onDelete={setDeleting}
          />
        )}
      </Loaded>
      {form && <OrganizationForm {...form} onClose={() => setForm(null)} />}
      {deleting && <DeleteOrganization record={deleting} onClose={() => setDeleting(null)} />}
    </Page>
  )
}
