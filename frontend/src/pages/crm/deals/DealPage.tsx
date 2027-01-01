import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTimeline } from '../../../api/activities'
import { useDeal } from '../../../api/deals'
import type { Deal } from '../../../api/types'
import { Loaded } from '../../../components/Loaded'
import { Page } from '../../../components/Page'
import { Panel } from '../../../components/Panel'
import { formatDate, money } from '../../../lib/format'
import { ActivityForm } from '../shared/ActivityForm'
import { Details, textLink } from '../shared/Details'
import { LateLabel, StageLabel } from '../shared/labels'
import { RecordActions } from '../shared/RecordActions'
import { Timeline } from '../shared/Timeline'
import { useRecordId } from '../shared/useRecordId'
import { DealForm } from './DealForm'
import { DeleteDeal } from './DeleteDeal'

export function DealPage() {
  const id = useRecordId()
  // The key gives each deal a fresh page, so a half-typed note can't follow you to another.
  return (
    <Loaded wholePage query={useDeal(id)}>
      {(data) => <View key={id} data={data} />}
    </Loaded>
  )
}

const DATE_NAME: Partial<Record<Deal['stage'], string>> = { Won: 'Date won', Lost: 'Date lost' }

function View({ data }: { data: Deal }) {
  const [open, setOpen] = useState<'edit' | 'delete' | null>(null)
  const timeline = useTimeline('deals', data.id)
  const navigate = useNavigate()
  const close = () => setOpen(null)

  return (
    <Page
      title={data.name}
      parent={{ to: '/deals', label: 'Deals' }}
      action={<RecordActions onEdit={() => setOpen('edit')} onDelete={() => setOpen('delete')} />}
    >
      <div className="grid grid-cols-[360px_minmax(0,1fr)] items-start gap-4">
        <Panel title="Details">
          <Details
            rows={[
              ['Value', <span className="num text-[27px] font-semibold">{money(data.value)}</span>],
              ['Stage', <StageLabel stage={data.stage} />],
              ['Probability', <span className="num">{data.probability}%</span>],
              [
                DATE_NAME[data.stage] ?? 'Expected close date',
                <span className="inline-flex items-center gap-2">
                  <span className="num">{formatDate(data.close_date)}</span>
                  {data.late && <LateLabel />}
                </span>,
              ],
              [
                'Organization',
                data.organization_id && (
                  <Link to={`/organizations/${data.organization_id}`} className={textLink}>
                    {data.organization_name}
                  </Link>
                ),
              ],
              [
                'Main contact',
                data.main_contact_id && (
                  <Link to={`/contacts/${data.main_contact_id}`} className={textLink}>
                    {data.main_contact_name}
                  </Link>
                ),
              ],
            ]}
          />
        </Panel>
        <div className="space-y-4">
          <ActivityForm owner={{ deal_id: data.id }} />
          <Loaded query={timeline}>{(entries) => <Timeline entries={entries} />}</Loaded>
        </div>
      </div>
      {open === 'edit' && <DealForm deal={data} onClose={close} />}
      {open === 'delete' && (
        <DeleteDeal
          record={data}
          onClose={close}
          onDeleted={() => void navigate('/deals', { replace: true })}
        />
      )}
    </Page>
  )
}
