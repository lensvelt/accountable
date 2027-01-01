import type { Month } from '../../../api/types'
import { HoverCard } from '../../../components/HoverCard'
import { formatMonth, money, plural } from '../../../lib/format'

/** The month pointed at, and the chart it was pointed at in. Both charts highlight it. */
export type PickedMonth = { index: number; chart: 'revenue' | 'deals' } | null

export type MonthChartProps = {
  months: Month[]
  picked: PickedMonth
  onPick: (picked: PickedMonth) => void
}

type MonthCardProps = { months: Month[]; index: number; x: number; y: number; within: number }

export function MonthCard({ months, index, ...place }: MonthCardProps) {
  const { month, revenue, deals } = months[index]
  const before = months[index - 1]
  const soFar = index === months.length - 1 ? ', so far' : ''
  return (
    <HoverCard
      {...place}
      title={`${formatMonth(month)} ${month.slice(0, 4)}${soFar}`}
      figure={money(revenue)}
    >
      <span>{plural(deals, 'deal')} won</span>
      {before && <span>{comparison(revenue - before.revenue, formatMonth(before.month))}</span>}
    </HoverCard>
  )
}

function comparison(change: number, before: string) {
  if (change === 0) return `Same as ${before}`
  return `${money(Math.abs(change))} ${change < 0 ? 'less' : 'more'} than ${before}`
}

type MonthNameProps = { x: number; y: number; month: string; strong: boolean; size?: number }

export const MonthName = ({ x, y, month, strong, size = 12 }: MonthNameProps) => (
  <text
    x={x}
    y={y}
    textAnchor="middle"
    fontSize={size}
    className={`num ${strong ? 'fill-midnight font-semibold' : 'fill-muted'}`}
  >
    {formatMonth(month)}
  </text>
)
