import { memo } from 'react'
import type { Card } from '../../../api/types'
import { formatDate, money } from '../../../lib/format'
import { STAGE_COLOR } from '../../../lib/stages'
import { LateLabel } from '../shared/labels'

/** What a card shows. Kept separate from dragging, so it is drawn again only if it changes. */
export const CardView = memo(function CardView({ card }: { card: Card }) {
  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_40px] gap-1">
        <div>
          <h3 className="text-sm leading-[1.3] font-[600] wrap-anywhere max-[1360px]:text-[13px]">
            {card.name}
          </h3>
          <p className="text-[12.5px] text-muted wrap-anywhere">{card.organization_name}</p>
        </div>
        <Ring card={card} />
      </div>
      <div className="mt-1.25 flex flex-wrap items-center justify-between gap-x-1.5 text-xs">
        <span className="num text-[13.5px] font-bold">{money(card.value)}</span>
        {card.late && <LateLabel />}
        <span className="num basis-full text-muted">{formatDate(card.close_date)}</span>
      </div>
    </>
  )
})

/** Fills to show the probability, with the percentage written inside it. */
function Ring({ card: { stage, probability } }: { card: Card }) {
  const fill = `conic-gradient(${STAGE_COLOR[stage]} ${probability}%, var(--color-gray-pale) 0)`
  return (
    <span className="grid size-10 place-items-center rounded-full" style={{ background: fill }}>
      <span className="num grid size-8 place-items-center rounded-full bg-panel text-[10.5px] font-semibold">
        {probability}%
      </span>
    </span>
  )
}
