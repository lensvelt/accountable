import { memo } from 'react'
import type { Entry } from '../../../api/types'
import { EmptyState } from '../../../components/EmptyState'
import { Panel } from '../../../components/Panel'
import { formatRecent } from '../../../lib/format'
import { EntryIcon } from '../shared/EntryIcon'
import { EntryOwner } from './EntryOwner'

type RecentActivityProps = { entries: Entry[]; today: string }

export const RecentActivity = memo(function RecentActivity(props: RecentActivityProps) {
  const { entries, today } = props
  return (
    <Panel title="Recent activity" className="flex min-h-60 flex-1 flex-col">
      {entries.length === 0 ? (
        <EmptyState message="Nothing yet. Notes, calls and emails show here once they are logged." />
      ) : (
        <ul className="-mr-2.5 min-h-0 flex-1 overflow-y-auto pr-2.5 [scrollbar-width:thin]">
          {entries.map((entry) => (
            <li
              key={`${entry.type}-${entry.id}`}
              className="grid grid-cols-[30px_1fr_auto] gap-x-2.75 py-2"
            >
              <EntryIcon type={entry.type} />
              <div>
                <p className="line-clamp-3 wrap-anywhere">{entry.description}</p>
                <p className="text-[13px] text-muted">
                  <EntryOwner entry={entry} />
                </p>
              </div>
              <span className="num text-xs text-muted">
                {formatRecent(entry.happened_at, today)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
})
