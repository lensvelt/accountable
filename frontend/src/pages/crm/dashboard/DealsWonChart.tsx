import type { PointerEvent } from 'react'
import { Bar, BarChart, XAxis, YAxis } from 'recharts'
import { TextVersion } from '../../../components/TextVersion'
import { clamp } from '../../../lib/charts'
import { formatLongMonth } from '../../../lib/format'
import { useGlide } from '../../../lib/useGlide'
import { useWidth } from '../../../lib/useWidth'
import { MonthCard, MonthName, type MonthChartProps } from './months'

const HEIGHT = 196
const TOP = 8
const NAMES = 24
const TRACK = HEIGHT - TOP - NAMES

export function DealsWonChart({ months, picked, onPick }: MonthChartProps) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const shown = useGlide(months.map(({ deals }) => deals))
  const most = Math.max(1, ...months.map(({ deals }) => deals))
  const step = width / months.length
  const barWidth = Math.min(20, step * 0.68)
  const hot = picked?.index ?? null

  const point = (event: PointerEvent<HTMLDivElement>) => {
    const { left } = event.currentTarget.getBoundingClientRect()
    const index = clamp(Math.floor((event.clientX - left) / step), 0, months.length - 1)
    onPick({ index, chart: 'deals' })
  }

  return (
    <>
      <div
        ref={ref}
        aria-hidden
        data-testid="deals-won"
        onPointerEnter={point}
        onPointerMove={point}
        onPointerLeave={() => onPick(null)}
        className="relative"
        style={{ height: HEIGHT }}
      >
        {width > 0 && (
          <BarChart
            width={width}
            height={HEIGHT}
            data={months.map(({ month }, index) => ({ month, deals: shown[index] }))}
            margin={{ top: TOP, right: 0, bottom: 0, left: 0 }}
            accessibilityLayer={false}
          >
            <YAxis hide domain={[0, most]} />
            <XAxis
              dataKey="month"
              height={NAMES}
              interval={0}
              tickLine={false}
              axisLine={false}
              tick={({ x, payload, index }) => (
                <MonthName
                  x={Number(x)}
                  y={HEIGHT - 6}
                  month={payload.value}
                  strong={index === hot}
                  size={10.5}
                />
              )}
            />
            <Bar
              dataKey="deals"
              barSize={barWidth}
              isAnimationActive={false}
              shape={({ x, index }: { x?: number; index?: number }) => (
                <MonthBar
                  x={x!}
                  width={barWidth}
                  deals={shown[index!]}
                  share={shown[index!] / most}
                  current={index === months.length - 1}
                  hot={index === hot}
                  faded={hot !== null && index !== hot}
                />
              )}
            />
          </BarChart>
        )}
        {picked?.chart === 'deals' && (
          <MonthCard
            months={months}
            index={picked.index}
            x={(picked.index + 0.5) * step}
            y={TOP + TRACK * (1 - months[picked.index].deals / most)}
            within={width}
          />
        )}
      </div>
      <TextVersion
        caption="Deals won by month"
        headings={['Month', 'Deals won']}
        rows={months.map(({ month, deals }) => [formatLongMonth(month), String(deals)])}
      />
    </>
  )
}

type MonthBarProps = {
  x: number
  width: number
  deals: number
  /** Of the busiest month. */
  share: number
  current: boolean
  hot: boolean
  faded: boolean
}

/** A bar on its pale track, with the count inside. */
function MonthBar({ x, width, deals, share, current, hot, faded }: MonthBarProps) {
  // Never shorter than it is wide, so the count always fits.
  const height = deals > 0 ? Math.max(width, share * TRACK) : 0
  const top = TOP + TRACK - height
  const round = width / 2
  const ink = hot ? 'fill-count-pointed' : current ? 'fill-count-current' : 'fill-midnight'
  return (
    <g opacity={faded ? 0.4 : 1} className="transition-opacity duration-150">
      <rect x={x} y={TOP} width={width} height={TRACK} rx={round} fill="var(--color-page)" />
      {height > 0 && (
        <>
          <rect
            x={x}
            y={top}
            width={width}
            height={height}
            rx={round}
            fill={hot ? 'var(--color-sea-deep)' : 'var(--color-sea)'}
            fillOpacity={current && !hot ? 0.45 : 1}
          />
          <text
            x={x + round}
            y={top + round + 5}
            textAnchor="middle"
            fontSize={Math.round(deals) > 99 ? 9 : 12}
            className={`num font-semibold ${ink}`}
          >
            {Math.round(deals)}
          </text>
        </>
      )}
    </g>
  )
}
