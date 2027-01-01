import { Plus } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useContacts } from '../../../api/contacts'
import type { Contact, Status } from '../../../api/types'
import { Button } from '../../../components/Button'
import { Choices } from '../../../components/Choices'
import { DataTable, type Column } from '../../../components/DataTable'
import { Loaded } from '../../../components/Loaded'
import { Page } from '../../../components/Page'
import { STATUSES } from '../../../lib/stages'
import { textLink } from '../shared/Details'
import { StatusLabel } from '../shared/labels'
import { ContactForm } from './ContactForm'
import { DeleteContact } from './DeleteContact'

const COLUMNS: Column<Contact>[] = [
  {
    id: 'name',
    heading: 'Name',
    width: '15%',
    value: (row) => row.name,
    show: (row) => (
      <Link to={`/contacts/${row.id}`} className={textLink}>
        {row.name}
      </Link>
    ),
  },
  {
    id: 'organization',
    heading: 'Organization',
    width: '17%',
    value: (row) => row.organization_name,
  },
  { id: 'job_title', heading: 'Job title', width: '17%', value: (row) => row.job_title },
  { id: 'email', heading: 'Email', width: '24%', value: (row) => row.email },
  { id: 'phone', heading: 'Phone', width: '15%', value: (row) => row.phone },
  {
    id: 'status',
    heading: 'Status',
    width: '12%',
    value: (row) => row.status,
    sortBy: (row) => STATUSES.indexOf(row.status),
    show: (row) => <StatusLabel status={row.status} />,
  },
]

const FILTERS = ['All', ...STATUSES] as const

export function ContactsPage() {
  const contacts = useContacts()
  const [params, setParams] = useSearchParams()
  const [form, setForm] = useState<{ contact?: Contact } | null>(null)
  const [deleting, setDeleting] = useState<Contact | null>(null)

  const status = FILTERS.find((choice) => choice === params.get('status')) ?? 'All'
  const matches = useCallback((contact: Contact) => contact.status === status, [status])
  const filterBy = (choice: 'All' | Status) =>
    setParams(
      (current) => {
        if (choice === 'All') current.delete('status')
        else current.set('status', choice)
        return current
      },
      { replace: true, state: { fromTable: true } },
    )

  return (
    <Page title="Contacts">
      <Loaded query={contacts}>
        {(rows) => (
          <DataTable
            noun="contact"
            columns={COLUMNS}
            rows={rows}
            firstSortedBy="name"
            filter={{
              control: (
                <Choices label="Status" choices={FILTERS} value={status} onChange={filterBy} />
              ),
              active: status !== 'All',
              matches,
              names: ['status'],
            }}
            add={
              <Button onClick={() => setForm({})}>
                <Plus size={18} aria-hidden />
                Add contact
              </Button>
            }
            onEdit={(contact) => setForm({ contact })}
            onDelete={setDeleting}
          />
        )}
      </Loaded>
      {form && <ContactForm {...form} onClose={() => setForm(null)} />}
      {deleting && <DeleteContact record={deleting} onClose={() => setDeleting(null)} />}
    </Page>
  )
}
