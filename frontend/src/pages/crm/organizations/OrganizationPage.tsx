import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useOrganization } from '../../../api/organizations'
import type { OrganizationPage as OrganizationDetails } from '../../../api/types'
import { Button } from '../../../components/Button'
import { EmptyState } from '../../../components/EmptyState'
import { Loaded } from '../../../components/Loaded'
import { Page } from '../../../components/Page'
import { Panel } from '../../../components/Panel'
import { plural } from '../../../lib/format'
import { ContactForm } from '../contacts/ContactForm'
import { DealForm } from '../deals/DealForm'
import { DealRows } from '../shared/DealRows'
import { Details, textLink } from '../shared/Details'
import { StatusLabel } from '../shared/labels'
import { RecordActions } from '../shared/RecordActions'
import { useRecordId } from '../shared/useRecordId'
import { DeleteOrganization } from './DeleteOrganization'
import { OrganizationForm } from './OrganizationForm'

export function OrganizationPage() {
  return (
    <Loaded wholePage query={useOrganization(useRecordId())}>
      {(data) => <View data={data} />}
    </Loaded>
  )
}

function View({ data }: { data: OrganizationDetails }) {
  const [open, setOpen] = useState<'edit' | 'delete' | 'contact' | 'deal' | null>(null)
  const navigate = useNavigate()
  const close = () => setOpen(null)

  const addContact = (
    <Button look="secondary" className="py-1.5! text-sm" onClick={() => setOpen('contact')}>
      <Plus size={16} aria-hidden />
      Add contact
    </Button>
  )
  const addDeal = (
    <Button look="secondary" className="py-1.5! text-sm" onClick={() => setOpen('deal')}>
      <Plus size={16} aria-hidden />
      Add deal
    </Button>
  )

  return (
    <Page
      title={data.name}
      parent={{ to: '/organizations', label: 'Organizations' }}
      action={<RecordActions onEdit={() => setOpen('edit')} onDelete={() => setOpen('delete')} />}
    >
      <div className="grid grid-cols-[340px_minmax(0,1fr)_minmax(0,1fr)] items-start gap-4">
        <Panel title="Details">
          <Details
            rows={[
              ['Industry', data.industry],
              [
                'Website',
                data.website && (
                  <a href={data.website} target="_blank" rel="noreferrer" className={textLink}>
                    {data.website.replace(/^https?:\/\//i, '')}
                  </a>
                ),
              ],
              ['Notes', data.notes],
            ]}
          />
        </Panel>
        <Panel title={plural(data.contacts.length, 'contact')} action={addContact}>
          {data.contacts.length === 0 ? (
            <EmptyState message="No contacts here yet." />
          ) : (
            <ul className="-mx-2">
              {data.contacts.map((contact) => (
                <li
                  key={contact.id}
                  className="flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 odd:bg-page/60"
                >
                  <div className="min-w-0">
                    <Link to={`/contacts/${contact.id}`} className={`${textLink} wrap-anywhere`}>
                      {contact.name}
                    </Link>
                    <p className="text-sm text-muted">{contact.job_title}</p>
                  </div>
                  <StatusLabel status={contact.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={plural(data.deals.length, 'deal')} action={addDeal}>
          {data.deals.length === 0 ? (
            <EmptyState message="No deals here yet." />
          ) : (
            <DealRows deals={data.deals} />
          )}
        </Panel>
      </div>
      {open === 'edit' && <OrganizationForm organization={data} onClose={close} />}
      {open === 'contact' && <ContactForm start={{ organization_id: data.id }} onClose={close} />}
      {open === 'deal' && <DealForm start={{ organization_id: data.id }} onClose={close} />}
      {open === 'delete' && (
        <DeleteOrganization
          record={data}
          onClose={close}
          onDeleted={() => void navigate('/organizations', { replace: true })}
        />
      )}
    </Page>
  )
}
