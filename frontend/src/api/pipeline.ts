import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { today } from '../lib/format'
import { cardsAbove, moveCard, placeBelow, type Move } from '../lib/pipeline'
import { request } from './client'
import type { Pipeline } from './types'

const KEY = ['pipeline']

/** A move still to be saved, and the cards it was dropped below. */
type Waiting = { move: Move; above: number[] }

/** The board isn't reloaded while it is `held`, so nothing shifts under a card being dragged. */
export const usePipeline = (held: boolean) =>
  useQuery({
    queryKey: KEY,
    queryFn: () => request<Pipeline>('GET', '/pipeline'),
    enabled: !held,
  })

/**
 * Moves cards on the screen at once, then saves the moves one after another.
 *
 * `confirmed` is the board as the server last described it. What is shown is always that, plus
 * any moves still waiting, so a failed save puts back only its own card.
 */
export function useMoves(onProblem: (message: string) => void) {
  const queryClient = useQueryClient()
  const confirmed = useRef<Pipeline | null>(null)
  const waiting = useRef<Waiting[]>([])
  const [saving, setSaving] = useState(false)

  const showWaiting = () => {
    const shown = waiting.current.reduce(
      (pipeline, { move }) => moveCard(pipeline, move, today()),
      confirmed.current!,
    )
    queryClient.setQueryData(KEY, shown)
  }

  /** After a failed save, places counted on a board that included it have to be counted again. */
  const recount = () => {
    let board = confirmed.current!
    waiting.current = waiting.current.map(({ move, above }) => {
      const recounted = { ...move, place: placeBelow(board, move, above) }
      board = moveCard(board, recounted, today())
      return { move: recounted, above }
    })
  }

  const saveAll = async () => {
    setSaving(true)
    while (waiting.current.length > 0) {
      const { id, ...body } = waiting.current[0].move
      let failed = false
      try {
        confirmed.current = await request<Pipeline>('POST', `/deals/${id}/move`, body)
      } catch (error) {
        failed = true
        onProblem(
          `The move wasn't saved, so the card is back where it was. ${(error as Error).message}`,
        )
      }
      waiting.current.shift()
      if (failed) recount()
      showWaiting()
    }
    setSaving(false)
    void queryClient.invalidateQueries()
  }

  const move = (next: Move) => {
    void queryClient.cancelQueries({ queryKey: KEY })
    const idle = waiting.current.length === 0
    if (idle) confirmed.current = queryClient.getQueryData<Pipeline>(KEY)!
    const shown = queryClient.getQueryData<Pipeline>(KEY)!
    waiting.current.push({ move: next, above: cardsAbove(shown, next) })
    showWaiting()
    if (idle) void saveAll()
  }

  return { move, saving }
}
