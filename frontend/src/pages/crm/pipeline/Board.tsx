import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Pipeline, Stage } from '../../../api/types'
import type { Move } from '../../../lib/pipeline'
import { STAGES } from '../../../lib/stages'
import { CardView } from './CardView'
import { Column } from './Column'

type BoardProps = {
  pipeline: Pipeline
  onMove: (move: Move) => void
  onAdd: (stage: Stage) => void
  /** Told when a card is picked up and when it is let go. */
  onHold: (held: boolean) => void
}

/** Where the held card would land. `place` leaves the held card itself out of the count. */
type Target = { stage: Stage; place: number }
type Held = { id: number; from: Target; byKeyboard: boolean }

const INSTRUCTIONS =
  'Press Enter to open the deal. To move it, press Space to pick it up, the arrow keys to choose a place, and Space again to drop it. Escape puts it back.'

const SILENT = {
  onDragStart: () => undefined,
  onDragOver: () => undefined,
  onDragEnd: () => undefined,
  onDragCancel: () => undefined,
}

/** The column the pointer is above, below or inside. Its whole height accepts a card. */
const columnUnderPointer: CollisionDetection = ({ droppableRects, pointerCoordinates }) => {
  if (!pointerCoordinates) return []
  const { x } = pointerCoordinates
  for (const [id, rect] of droppableRects) {
    if (x >= rect.left - 6 && x <= rect.right + 6) return [{ id }]
  }
  return []
}

/** How many cards in a column are above the pointer, leaving out the one being dragged. */
function placeUnderPointer(stage: Stage, y: number, held: Held): number {
  const cards = document.querySelectorAll<HTMLElement>(`[data-stage="${stage}"] [data-index]`)
  let index = 0
  for (const card of cards) {
    const { top, height } = card.getBoundingClientRect()
    if (y < top + height / 2) break
    index = Number(card.dataset.index) + 1
  }
  // Cards above the ones drawn still count.
  if (index === 0 && cards.length > 0) index = Number(cards[0].dataset.index)
  return held.from.stage === stage && index > held.from.place ? index - 1 : index
}

export function Board({ pipeline, onMove, onAdd, onHold }: BoardProps) {
  const [held, setHeld] = useState<Held | null>(null)
  const [target, setTarget] = useState<Target | null>(null)
  const [message, setMessage] = useState('')
  // The same two again, for listeners that outlive a single drawing of the board.
  const now = useRef<{ held: Held | null; target: Target | null }>({ held: null, target: null })
  const pointer = useRef({ x: 0, y: 0 })

  const deals = (stage: Stage) => pipeline.columns.find((column) => column.stage === stage)!.deals
  const card = held && deals(held.from.stage).find(({ id }) => id === held.id)
  const room = (stage: Stage) =>
    deals(stage).length - (now.current.held?.from.stage === stage ? 1 : 0)

  // This and `aimAtPointer` read only refs, so they never change. That keeps the listeners below
  // in place for as long as a card is held.
  const aim = useCallback((next: Target | null) => {
    const last = now.current.target
    if (last?.stage === next?.stage && last?.place === next?.place) return
    now.current.target = next
    setTarget(next)
  }, [])

  const say = ({ stage, place }: Target, name?: string) =>
    setMessage(`${name ? `${name}: ` : ''}${stage}, place ${place + 1} of ${room(stage) + 1}.`)

  const arrows: KeyboardCoordinateGetter = (event) => {
    const aimed = now.current.target
    if (!aimed) return undefined
    const column = STAGES.indexOf(aimed.stage)
    const across = (by: number): Target => {
      const stage = STAGES[Math.max(0, Math.min(STAGES.length - 1, column + by))]
      return { stage, place: Math.min(aimed.place, room(stage)) }
    }
    const next: Record<string, () => Target> = {
      ArrowUp: () => ({ ...aimed, place: Math.max(0, aimed.place - 1) }),
      ArrowDown: () => ({ ...aimed, place: Math.min(room(aimed.stage), aimed.place + 1) }),
      ArrowLeft: () => across(-1),
      ArrowRight: () => across(1),
    }
    if (!next[event.code]) return undefined
    event.preventDefault()
    const chosen = next[event.code]()
    aim(chosen)
    say(chosen)
    // Places are counted in cards, so there are no coordinates to give back.
    return undefined
  }

  const sensors = useSensors(
    // A press becomes a drag only once it moves, so a click still opens the deal.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: arrows,
      keyboardCodes: { start: ['Space'], end: ['Space'], cancel: ['Escape', 'Tab'] },
    }),
  )

  const aimAtPointer = useCallback(() => {
    const { held } = now.current
    if (!held || held.byKeyboard) return
    const { x, y } = pointer.current
    const lists = [...document.querySelectorAll<HTMLElement>('[data-stage]')]
    const list = lists.find((element) => {
      const { left, right } = element.getBoundingClientRect()
      return x >= left - 2 && x <= right + 2
    })
    const stage = list?.dataset.stage as Stage | undefined
    aim(stage ? { stage, place: placeUnderPointer(stage, y, held) } : null)
  }, [aim])

  // While a card is held, follow the pointer and any scrolling beneath it. Letting go of a card
  // also counts as a click on it, which must not open the deal.
  useEffect(() => {
    if (!held) return
    if (held.byKeyboard) {
      // Reaching for the mouse puts the card back, so the next click and key work as usual.
      const putBack = () =>
        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }))
      window.addEventListener('pointerdown', putBack, true)
      return () => window.removeEventListener('pointerdown', putBack, true)
    }
    const follow = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY }
      aimAtPointer()
    }
    const ignore = (event: MouseEvent) => {
      event.preventDefault()
      event.stopPropagation()
    }
    window.addEventListener('pointermove', follow)
    window.addEventListener('scroll', aimAtPointer, true)
    window.addEventListener('click', ignore, true)
    return () => {
      window.removeEventListener('pointermove', follow)
      window.removeEventListener('scroll', aimAtPointer, true)
      setTimeout(() => window.removeEventListener('click', ignore, true))
    }
  }, [held, aimAtPointer])

  const pickUp = ({ active, activatorEvent }: DragStartEvent) => {
    const id = Number(active.id)
    const column = pipeline.columns.find(({ deals }) => deals.some((each) => each.id === id))!
    const place = column.deals.findIndex((each) => each.id === id)
    const from = { stage: column.stage, place }
    const byKeyboard = activatorEvent instanceof KeyboardEvent
    now.current.held = { id, from, byKeyboard }
    setHeld(now.current.held)
    aim(from)
    say(from, `Picked up ${column.deals[place].name}`)
    onHold(true)
  }

  const letGo = () => {
    now.current.held = null
    setHeld(null)
    aim(null)
    onHold(false)
  }

  const drop = () => {
    const { held, target } = now.current
    if (held && target) {
      const moved = target.stage !== held.from.stage || target.place !== held.from.place
      if (moved) onMove({ id: held.id, ...target })
      say(target, moved ? 'Dropped' : 'Put back')
    }
    letGo()
  }

  const cancel = () => {
    setMessage('Put back where it was.')
    letGo()
  }

  /** The place as it looks on screen, where the held card still takes up room. */
  const markerIn = (stage: Stage) => {
    if (!held || target?.stage !== stage) return null
    const afterHeld = held.from.stage === stage && target.place > held.from.place
    return afterHeld ? target.place + 1 : target.place
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={columnUnderPointer}
      accessibility={{
        announcements: SILENT,
        screenReaderInstructions: { draggable: INSTRUCTIONS },
      }}
      onDragStart={pickUp}
      onDragEnd={drop}
      onDragCancel={cancel}
    >
      <div className="grid min-h-0 flex-1 grid-cols-6 gap-3">
        {pipeline.columns.map((column) => {
          const marker = markerIn(column.stage)
          return (
            <Column
              key={column.stage}
              column={column}
              marker={marker}
              reveal={held?.byKeyboard ? marker : null}
              onAdd={onAdd}
            />
          )
        })}
      </div>
      <div aria-live="assertive" className="sr-only" data-testid="announcement">
        {message}
      </div>
      <DragOverlay dropAnimation={null}>
        {card && !held.byKeyboard && (
          <div className="rotate-2 cursor-grabbing rounded-card bg-float px-3 py-2.5 max-[1360px]:px-2.5 shadow-float">
            <CardView card={card} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
