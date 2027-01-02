import { Check, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useDeleteActivity, useEditActivity } from '../../../api/activities'
import type { Entry } from '../../../api/types'
import { IconButton } from '../../../components/Button'
import { DeleteDialog } from '../../../components/DeleteDialog'
import { EmptyState } from '../../../components/EmptyState'
import { Label } from '../../../components/Label'
import { Panel } from '../../../components/Panel'
import { useToast } from '../../../components/Toast'
import { formatDate, formatDue, formatMoment, today } from '../../../lib/format'
import { ActivityDialog } from './ActivityDialog'
import { textLink } from './Details'
import { EntryIcon } from './EntryIcon'

type TimelineProps = {
  entries: Entry[]
  /** On a contact's page, each entry from a deal names that deal and links to it. */
  nameDeals?: boolean
}

export function Timeline({ entries, nameDeals }: TimelineProps) {
  const [editing, setEditing] = useState<Entry | null>(null)
  const [deleting, setDeleting] = useState<Entry | null>(null)
  const remove = useDeleteActivity()

  return (
    <Panel title="Timeline">
      {entries.length === 0 ? (
        <EmptyState message="Nothing has happened yet. Log a note, call or email above." />
      ) : (
        <ol className="space-y-1">
          {entries.map((entry) => (
            <li key={entry.id} className="flex gap-3 py-2">
              <EntryIcon type={entry.type} />
              {entry.type === 'stage_change' ? (
                <StageChange entry={entry} nameDeals={nameDeals} />
              ) : (
                <Activity
                  entry={entry}
                  nameDeals={nameDeals}
                  onEdit={() => setEditing(entry)}
                  onDelete={() => {
                    // Clears any error left by an earlier attempt on another entry.
                    remove.reset()
                    setDeleting(entry)
                  }}
                />
              )}
            </li>
          ))}
        </ol>
      )}
      {editing && <ActivityDialog activity={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <DeleteDialog
          id={deleting.id}
          name={`this ${deleting.type.toLowerCase()}`}
          kind={deleting.type.toLowerCase()}
          impact={{ data: deleting, error: null }}
          warning={(entry) => [
            `“${entry.description}”`,
            ...(entry.follow_up_date ? ['Its follow-up will be deleted too.'] : []),
          ]}
          remove={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </Panel>
  )
}

const DealName = ({ entry, className = '' }: { entry: Entry; className?: string }) =>
  entry.deal_id !== null && (
    <Link
      to={`/deals/${entry.deal_id}`}
      className={`${textLink} text-sm wrap-anywhere ${className}`}
    >
      {entry.deal_name}
    </Link>
  )

/** Who added an entry, beside when it happened. */
const WhoAndWhen = ({ entry, className = '' }: { entry: Entry; className?: string }) => (
  <span className={`ml-auto flex shrink-0 gap-2 text-sm text-muted ${className}`}>
    <span className="max-w-44 truncate" title={entry.created_by_name}>
      {entry.created_by_name}
    </span>
    <span className="num">{formatMoment(entry.happened_at)}</span>
  </span>
)

function StageChange({ entry, nameDeals }: { entry: Entry; nameDeals?: boolean }) {
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 text-sm text-muted">
      <span>{entry.description}</span>
      {nameDeals && <DealName entry={entry} />}
      <WhoAndWhen entry={entry} className="pr-18" />
    </div>
  )
}

type ActivityProps = {
  entry: Entry
  nameDeals?: boolean
  onEdit: () => void
  onDelete: () => void
}

function Activity({ entry, nameDeals, onEdit, onDelete }: ActivityProps) {
  const what = entry.type.toLowerCase()
  return (
    <div className="min-w-0 flex-1">
      {/* Everything lines up with the first line of a long deal name. Buttons are 32px tall. */}
      <div className="flex items-start gap-2">
        <span className="leading-8 font-semibold">{entry.type}</span>
        {nameDeals && <DealName entry={entry} className="my-1.5" />}
        <WhoAndWhen entry={entry} className="leading-8" />
        <span className="flex">
          <IconButton label={`Edit ${what}`} onClick={onEdit}>
            <Pencil size={15} aria-hidden />
          </IconButton>
          <IconButton label={`Delete ${what}`} onClick={onDelete}>
            <Trash2 size={15} aria-hidden />
          </IconButton>
        </span>
      </div>
      <p className="pr-16 whitespace-pre-wrap wrap-anywhere">{entry.description}</p>
      {entry.follow_up_date && <FollowUp entry={entry} date={entry.follow_up_date} />}
    </div>
  )
}

function FollowUp({ entry, date }: { entry: Entry; date: string }) {
  const edit = useEditActivity()
  const toast = useToast()
  const overdue = !entry.done && date < today()

  const toggle = () =>
    edit.mutate({ id: entry.id, done: !entry.done }, { onError: (error) => toast(error.message) })

  return (
    <div className="mt-1.5 flex items-center gap-2 text-sm">
      <button
        type="button"
        role="checkbox"
        aria-checked={entry.done}
        aria-label={`Follow-up done: ${entry.description}`}
        disabled={edit.isPending}
        onClick={toggle}
        className={`grid size-5 place-items-center rounded-full border-2 ${entry.done ? 'border-sea-deep bg-sea text-midnight' : 'border-outline hover:border-sea-deep hover:bg-sea-pale'}`}
      >
        {entry.done && <Check size={12} strokeWidth={3.5} aria-hidden />}
      </button>
      <span className="text-muted">{entry.done ? 'Followed up, due' : 'Follow up'}</span>
      {overdue ? (
        <Label tone="raspberry">{formatDue(date)}</Label>
      ) : (
        <span className="num text-muted">{entry.done ? formatDate(date) : formatDue(date)}</span>
      )}
    </div>
  )
}
