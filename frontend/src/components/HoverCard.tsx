import type { ReactNode } from 'react'
import { clamp } from '../lib/charts'

type HoverCardProps = {
  /** The point it describes, measured inside the chart. */
  x: number
  y: number
  /** The chart's width, which the card stays within. */
  within: number
  title: string
  figure: string
  children: ReactNode
}

const HALF_WIDTH = 90

/** Exact figures for whatever is pointed at. Screen readers get them from the text version. */
export function HoverCard({ x, y, within, title, figure, children }: HoverCardProps) {
  return (
    <div
      aria-hidden
      data-testid="hover-card"
      style={{ left: clamp(x, HALF_WIDTH, within - HALF_WIDTH), top: y - 16 }}
      className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full animate-appear rounded-xl bg-white px-3.75 py-2.75 text-[13px] leading-normal whitespace-nowrap text-muted shadow-float transition-[left,top] duration-150 ease-out [&>*]:block"
    >
      <span>{title}</span>
      <b className="num text-xl leading-[1.35] font-semibold text-midnight">{figure}</b>
      {children}
    </div>
  )
}
