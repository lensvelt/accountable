import { useDraggable } from '@dnd-kit/core'
import { Link } from 'react-router'
import type { Card } from '../../../api/types'
import { CardView } from './CardView'

/** A card on the board. Clicking it, or pressing Enter, opens the deal. */
export function BoardCard({ card }: { card: Card }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: card.id })
  return (
    <Link
      ref={setNodeRef}
      to={`/deals/${card.id}`}
      // The browser's own way of dragging links would get in the way.
      draggable={false}
      aria-describedby={attributes['aria-describedby']}
      aria-roledescription="draggable card"
      className={`block cursor-grab rounded-card bg-panel px-3 py-2.5 max-[1360px]:px-2.5 shadow-card select-none ${isDragging ? 'opacity-35' : ''}`}
      {...listeners}
    >
      <CardView card={card} />
    </Link>
  )
}
