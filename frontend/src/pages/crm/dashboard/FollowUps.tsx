import { useVirtualizer } from '@tanstack/react-virtual'
import { memo, useRef, type MouseEvent } from 'react'
import { useEditActivity } from '../../../api/activities'
import type { Entry } from '../../../api/types'
import { EmptyState } from '../../../components/EmptyState'
import { Label } from '../../../components/Label'
import { Panel } from '../../../components/Panel'
import { useToast } from '../../../components/Toast'
import { formatDue } from '../../../lib/format'
import { EntryOwner } from './EntryOwner'

type FollowUpsProps = { entries: Entry[]; today: string }

/** Longer lists draw only the rows near the part in view, which keeps the dashboard quick. */
const DRAW_ALL_UP_TO = 50
const USUAL_HEIGHT = 80

export const FollowUps = memo(function FollowUps({ entries, today }: FollowUpsProps) {
  const scroller = useRef<HTMLUListElement>(null)
  const drawAll = entries.length <= DRAW_ALL_UP_TO
  const virtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: () => scroller.current,
    getItemKey: (index) => entries[index].id,
    estimateSize: () => USUAL_HEIGHT,
    overscan: 5,
    enabled: !drawAll,
  })
  const items = virtualizer.getVirtualItems()
  const drawn = drawAll ? entries.map((_, index) => index) : items.map(({ index }) => index)
  const before = drawAll ? 0 : (items[0]?.start ?? 0)
  const after = drawAll ? 0 : virtualizer.getTotalSize() - (items.at(-1)?.end ?? 0)

  const edit = useEditActivity()
  const toast = useToast()

  const markDone =
    ({ id, description }: Entry) =>
    async (event: MouseEvent<HTMLButtonElement>) => {
      const button = event.currentTarget
      const item = button.closest('li')
      const neighbour = item?.nextElementSibling ?? item?.previousElementSibling
      try {
        // Waited for one by one, so each is reported even when several are marked quickly.
        await edit.mutateAsync({ id, done: true })
      } catch (error) {
        toast(`“${description}” wasn't marked done. ${(error as Error).message}`)
        return
      }
      toast('Follow-up done')
      // Its row is about to go, so the keyboard carries on from the next one.
      if (document.activeElement === button) neighbour?.querySelector('button')?.focus()
    }

  return (
    <Panel
      title="Follow-ups"
      action={<span className="num text-sm text-muted">{entries.length}</span>}
    >
      {entries.length === 0 ? (
        <EmptyState message="Nothing to follow up. Add a follow-up date when you log a note, call or email." />
      ) : (
        <ul
          ref={scroller}
          className="-mr-2.5 -ml-1.5 max-h-88 overflow-y-auto pr-2.5 pl-1.5 [scrollbar-width:thin]"
        >
          {before > 0 && <li aria-hidden style={{ height: before }} />}
          {drawn.map((index) => {
            const entry = entries[index]
            const due = entry.follow_up_date!
            return (
              <li
                key={entry.id}
                ref={drawAll ? undefined : virtualizer.measureElement}
                data-index={index}
                className="grid grid-cols-[22px_1fr_auto] gap-x-3 gap-y-0.5 py-2.25"
              >
                <button
                  type="button"
                  aria-label={`Mark done: ${entry.description}`}
                  title="Mark done"
                  onClick={markDone(entry)}
                  className="mt-px size-5 rounded-full border-2 border-outline transition-colors hover:border-sea-deep hover:bg-sea focus-visible:outline-offset-0"
                />
                <p className="line-clamp-3 font-[550] wrap-anywhere">{entry.description}</p>
                {due < today ? (
                  <span className="num flex h-max text-[13px]">
                    <Label tone="raspberry" size="text-[13px]">
                      {formatDue(due, today)}
                    </Label>
                  </span>
                ) : (
                  <span className="num text-[13px] text-muted">{formatDue(due, today)}</span>
                )}
                <p className="col-start-2 text-[13px] text-muted">
                  <EntryOwner entry={entry} withOrganization />
                </p>
              </li>
            )
          })}
          {after > 0 && <li aria-hidden style={{ height: after }} />}
        </ul>
      )}
    </Panel>
  )
})
