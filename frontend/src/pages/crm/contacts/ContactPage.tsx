import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTimeline } from '../../../api/activities'
import { useContact } from '../../../api/contacts'
import type { ContactPage as ContactDetails } from '../../../api/types'
import { Button } from '../../../components/Button'
import { EmptyState } from '../../../components/EmptyState'
import { Loaded } from '../../../components/Loaded'
import { Page } from '../../../components/Page'
import { Panel } from '../../../components/Panel'
import { plural } from '../../../lib/format'
import { DealForm } from '../deals/DealForm'
import { ActivityForm } from '../shared/ActivityForm'
import { DealRows } from '../shared/DealRows'
import { Details, textLink } from '../shared/Details'
import { StatusLabel } from '../shared/labels'
import { RecordActions } from '../shared/RecordActions'
import { Timeline } from '../shared/Timeline'
import { useRecordId } from '../shared/useRecordId'
import { ContactForm } from './ContactForm'
import { DeleteContact } from './DeleteContact'

export function ContactPage() {
  const id = useRecordId()
  // The key gives each contact a fresh page, so a half-typed note can't follow you to another.
  return (
    <Loaded wholePage query={useContact(id)}>
      {(data) => <View key={id} data={data} />}
    </Loaded>
  )
}

function View({ data }: { data: ContactDetails }) {
  const [open, setOpen] = useState<'edit' | 'delete' | 'deal' | null>(null)
  const timeline = useTimeline('contacts', data.id)
  const navigate = useNavigate()
  const close = () => setOpen(null)

  return (
    <Page
      title={data.name}
      parent={{ to: '/contacts', label: 'Contacts' }}
      action={<RecordActions onEdit={() => setOpen('edit')} onDelete={() => setOpen('delete')} />}
    >
      <div className="grid grid-cols-[360px_minmax(0,1fr)] items-start gap-4">
        <div className="space-y-4">
          <Panel title="Details">
            <Details
              rows={[
                ['Status', <StatusLabel status={data.status} />],
                ['Job title', data.job_title],
                [
                  'Organization',
                  data.organization_id && (
                    <Link to={`/organizations/${data.organization_id}`} className={textLink}>
                      {data.organization_name}
                    </Link>
                  ),
                ],
                [
                  'Email',
                  data.email && (
                    <a href={`mailto:${data.email}`} className={textLink}>
                      {data.email}
                    </a>
                  ),
                ],
                ['Phone', data.phone],
              ]}
            />
          </Panel>
          <Panel
            title={plural(data.deals.length, 'deal')}
            action={
              <Button look="secondary" className="py-1.5! text-sm" onClick={() => setOpen('deal')}>
                <Plus size={16} aria-hidden />
                Add deal
              </Button>
            }
          >
            {data.deals.length === 0 ? (
              <EmptyState message="No deals with this contact yet." />
            ) : (
              <DealRows deals={data.deals} showOrganization />
            )}
          </Panel>
        </div>
        <div className="space-y-4">
          <ActivityForm owner={{ contact_id: data.id }} />
          <Loaded query={timeline}>{(entries) => <Timeline entries={entries} nameDeals />}</Loaded>
        </div>
      </div>
      {open === 'edit' && <ContactForm contact={data} onClose={close} />}
      {open === 'deal' && (
        <DealForm
          start={{ main_contact_id: data.id, organization_id: data.organization_id }}
          onClose={close}
        />
      )}
      {open === 'delete' && (
        <DeleteContact
          record={data}
          onClose={close}
          onDeleted={() => void navigate('/contacts', { replace: true })}
        />
      )}
    </Page>
  )
}
