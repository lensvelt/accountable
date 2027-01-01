import { useDroppable } from '@dnd-kit/core'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Plus } from 'lucide-react'
import { memo, useEffect, useRef } from 'react'
import type { PipelineColumn, Stage } from '../../../api/types'
import { money, moneyFromCents } from '../../../lib/format'
import { BoardCard } from './BoardCard'

const HEADING: Record<Stage, string> = {
  New: 'bg-sea text-midnight',
  Qualified: 'bg-marigold text-midnight',
  Proposal: 'bg-coral text-midnight',
  Negotiation: 'bg-negotiation text-white',
  Won: 'bg-solid text-on-solid',
  Lost: 'bg-lost text-white',
}

/** Longer columns draw only the cards near the part in view, which keeps big boards quick. */
const DRAW_ALL_UP_TO = 40
const USUAL_HEIGHT = 123

type ColumnProps = {
  column: PipelineColumn
  /** Where a dragged card would land, counted among all the cards here, or null if elsewhere. */
  marker: number | null
  /** A place to bring into view, for someone moving a card with the keyboard. */
  reveal: number | null
  onAdd: (stage: Stage) => void
}

export const Column = memo(function Column({ column, marker, reveal, onAdd }: ColumnProps) {
  const { stage, deals } = column
  const { setNodeRef } = useDroppable({ id: stage })
  const scroller = useRef<HTMLDivElement | null>(null)

  const drawAll = deals.length <= DRAW_ALL_UP_TO
  const virtualizer = useVirtualizer({
    count: deals.length,
    getScrollElement: () => scroller.current,
    getItemKey: (index) => deals[index].id,
    estimateSize: () => USUAL_HEIGHT,
    overscan: 6,
    enabled: !drawAll,
  })
  const items = virtualizer.getVirtualItems()
  const drawn = drawAll ? deals.map((_, index) => index) : items.map(({ index }) => index)
  const before = drawAll ? 0 : (items[0]?.start ?? 0)
  const after = drawAll ? 0 : virtualizer.getTotalSize() - (items.at(-1)?.end ?? 0)

  useEffect(() => {
    if (reveal === null || deals.length === 0) return
    const index = Math.min(reveal, deals.length - 1)
    if (drawAll)
      scroller.current
        ?.querySelector(`[data-index="${index}"]`)
        ?.scrollIntoView({ block: 'nearest' })
    else virtualizer.scrollToIndex(index)
  }, [reveal, deals.length, drawAll, virtualizer])

  return (
    <section aria-label={stage} className="flex min-h-0 min-w-40 flex-col">
      <div className={`mb-2.5 rounded-xl px-3.5 pt-3 pb-3.25 leading-[1.35] ${HEADING[stage]}`}>
        <div className="flex justify-between text-[15px] leading-[1.3]">
          <h2 className="font-semibold">{stage}</h2>
          <span className="num text-[12.5px] font-semibold">
            {column.count.toLocaleString('en-US')}
          </span>
        </div>
        <p
          className="num mt-1.5 text-xl leading-[1.35] font-semibold tracking-[-0.06em]"
          data-figure="value"
        >
          {money(column.value)}
        </p>
        <p data-figure="expected">
          <span className="text-[12.5px]">
            <span className="num">{moneyFromCents(column.expected_cents)}</span> expected
          </span>
        </p>
      </div>
      <button
        type="button"
        aria-label={`Add deal in ${stage}`}
        onClick={() => onAdd(stage)}
        className="mb-1 flex items-center justify-center gap-1.5 rounded-card bg-gray-pale p-2 text-[13.5px] font-[600] transition-colors hover:bg-button-hover"
      >
        <Plus size={15} aria-hidden />
        Add deal
      </button>
      <div
        ref={(element) => {
          setNodeRef(element)
          scroller.current = element
        }}
        data-stage={stage}
        className="relative -mx-1 min-h-20 flex-1 overflow-y-auto px-1 pt-1 [scrollbar-color:var(--color-scrollbar)_transparent] [scrollbar-width:thin]"
      >
        {deals.length === 0 && (
          <>
            {marker !== null && <Marker className="top-0" />}
            <p className="px-2 py-4 text-center text-sm text-muted">No deals in {stage}</p>
          </>
        )}
        <ul>
          {before > 0 && <li aria-hidden style={{ height: before }} />}
          {drawn.map((index) => (
            <li
              key={deals[index].id}
              ref={drawAll ? undefined : virtualizer.measureElement}
              data-index={index}
              className="relative pb-1.75"
            >
              {marker === index && <Marker className="-top-1.25" />}
              <BoardCard card={deals[index]} />
              {marker === deals.length && index === deals.length - 1 && (
                <Marker className="bottom-0.5" />
              )}
            </li>
          ))}
          {after > 0 && <li aria-hidden style={{ height: after }} />}
        </ul>
      </div>
    </section>
  )
})

/** Drawn above the card being dragged, which would otherwise hide it. */
const Marker = ({ className }: { className: string }) => (
  <div
    data-marker
    className={`pointer-events-none absolute inset-x-0 z-1000 h-1 rounded-full bg-link ${className}`}
  />
)
