import { useId, type KeyboardEvent, type PointerEvent } from 'react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { TextVersion } from '../../../components/TextVersion'
import { axisTicks, clamp } from '../../../lib/charts'
import { formatLongMonth, money, plural, shortMoney } from '../../../lib/format'
import { useGlide } from '../../../lib/useGlide'
import { useWidth } from '../../../lib/useWidth'
import { MonthCard, MonthName, type MonthChartProps } from './months'

const HEIGHT = 272
const EDGE = { top: 34, right: 34, bottom: 30, left: 50 }
const BASE = HEIGHT - EDGE.bottom

const DEEP_SEA = 'var(--color-sea-deep)'

export function RevenueChart({ months, picked, onPick }: MonthChartProps) {
  const id = useId()
  const [ref, width] = useWidth<HTMLDivElement>()
  const shown = useGlide(months.map(({ revenue }) => revenue))

  const last = months.length - 1
  const ticks = axisTicks(Math.max(...months.map(({ revenue }) => revenue)))
  const top = ticks.at(-1)!
  const step = (width - EDGE.left - EDGE.right) / last
  const x = (index: number) => EDGE.left + index * step
  const y = (revenue: number) => BASE - (revenue / top) * (BASE - EDGE.top)

  const average = months.slice(0, last).reduce((sum, { revenue }) => sum + revenue, 0) / last
  const peak = months.reduce(
    (best, { revenue }, i) => (revenue > months[best].revenue ? i : best),
    0,
  )
  const hot = picked?.index ?? null

  const pick = (index: number) => onPick({ index: clamp(index, 0, last), chart: 'revenue' })

  const point = (event: PointerEvent<HTMLDivElement>) => {
    const { left } = event.currentTarget.getBoundingClientRect()
    pick(Math.round((event.clientX - left - EDGE.left) / step))
  }

  const press = (event: KeyboardEvent) => {
    const places: Record<string, number> = {
      ArrowLeft: (hot ?? last + 1) - 1,
      ArrowRight: (hot ?? -1) + 1,
      Home: 0,
      End: last,
    }
    if (event.key === 'Escape') onPick(null)
    if (!(event.key in places)) return
    event.preventDefault()
    pick(places[event.key])
  }

  // The same curve is drawn twice, and each copy shows only its own part, so they join smoothly.
  const curve = {
    dataKey: 'revenue',
    type: 'monotone',
    stroke: DEEP_SEA,
    strokeLinecap: 'round',
    fill: `url(#${id}-fade)`,
    isAnimationActive: false,
    activeDot: false,
  } as const

  const read = months[hot ?? last]
  return (
    <>
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label="Revenue won by month. Use the left and right arrow keys to read each month."
        aria-valuemin={1}
        aria-valuemax={months.length}
        aria-valuenow={(hot ?? last) + 1}
        aria-valuetext={`${formatLongMonth(read.month)}: ${money(read.revenue)}, ${plural(read.deals, 'deal')} won`}
        onPointerEnter={point}
        onPointerMove={point}
        onPointerLeave={() => onPick(null)}
        onKeyDown={press}
        onBlur={() => onPick(null)}
        className="relative cursor-crosshair rounded-card"
        style={{ height: HEIGHT }}
      >
        {width > 0 && (
          <AreaChart
            width={width}
            height={HEIGHT}
            data={months.map(({ month }, index) => ({ month, revenue: shown[index] }))}
            margin={{ top: EDGE.top, right: EDGE.right, bottom: 0, left: 0 }}
            accessibilityLayer={false}
            className="num text-xs"
          >
            <defs>
              <linearGradient id={`${id}-fade`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--color-sea)" stopOpacity={0.5} />
                <stop offset="1" stopColor="var(--color-sea)" stopOpacity={0.03} />
              </linearGradient>
              <clipPath id={`${id}-finished`}>
                <rect x={0} y={0} width={x(last - 1)} height={BASE} />
              </clipPath>
              <clipPath id={`${id}-current`}>
                <rect x={x(last - 1)} y={0} width={step + EDGE.right} height={BASE} />
              </clipPath>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--color-gray-pale)" strokeOpacity={0.75} />
            <YAxis
              width={EDGE.left}
              domain={[0, top]}
              ticks={ticks}
              tickLine={false}
              axisLine={false}
              tick={({ y, payload }) => (
                <text
                  x={38}
                  y={Number(y) + 4}
                  textAnchor="end"
                  fontSize={12}
                  className="fill-muted"
                >
                  {shortMoney(payload.value)}
                </text>
              )}
            />
            <XAxis
              dataKey="month"
              height={EDGE.bottom}
              interval={0}
              tickLine={false}
              axisLine={false}
              tick={({ x, payload, index }) => (
                <MonthName
                  x={Number(x)}
                  y={HEIGHT - 7}
                  month={payload.value}
                  strong={index === hot}
                  size={index === hot ? 13 : 12}
                />
              )}
            />
            {hot !== null && (
              <rect
                x={x(hot) - 22}
                y={EDGE.top - 20}
                width={44}
                height={BASE - EDGE.top + 20}
                rx={10}
                fill="var(--color-gray-pale)"
                opacity={0.7}
              />
            )}
            <Area {...curve} strokeWidth={3.5} fillOpacity={1} clipPath={`url(#${id}-finished)`} />
            <Area
              {...curve}
              strokeWidth={3}
              strokeDasharray="1 7"
              fillOpacity={0.4}
              clipPath={`url(#${id}-current)`}
            />
          </AreaChart>
        )}
        {width > 0 && (
          // Drawn above the chart, so the curve never covers a mark.
          <svg
            aria-hidden
            width={width}
            height={HEIGHT}
            className="pointer-events-none absolute inset-0 overflow-visible"
          >
            {average > 0 && (
              <>
                <path
                  d={`M${EDGE.left} ${y(average)}H${width - EDGE.right}`}
                  stroke="var(--color-outline)"
                  strokeDasharray="2 5"
                  strokeLinecap="round"
                />
                <text x={EDGE.left + 6} y={y(average) - 8} fontSize={12} className="num fill-muted">
                  Average {shortMoney(average)}
                </text>
              </>
            )}
            {hot !== null ? (
              <Dot x={x(hot)} y={y(shown[hot])} size={7} />
            ) : (
              <>
                {months[peak].revenue > 0 && (
                  <>
                    <Dot x={x(peak)} y={y(shown[peak])} size={5} />
                    <text
                      x={x(peak)}
                      y={y(shown[peak]) - 17}
                      textAnchor="middle"
                      fontSize={13}
                      className="num fill-midnight font-semibold"
                    >
                      {shortMoney(shown[peak])}
                    </text>
                  </>
                )}
                {peak !== last && <Dot x={x(last)} y={y(shown[last])} size={5} />}
              </>
            )}
          </svg>
        )}
        {picked?.chart === 'revenue' && (
          <MonthCard
            months={months}
            index={picked.index}
            x={x(picked.index)}
            y={y(months[picked.index].revenue)}
            within={width}
          />
        )}
      </div>
      <TextVersion
        caption="Revenue won by month"
        headings={['Month', 'Revenue won']}
        rows={months.map(({ month, revenue }) => [formatLongMonth(month), money(revenue)])}
      />
    </>
  )
}

const Dot = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <>
    <circle cx={x} cy={y} r={size + 5} fill="var(--color-sea)" opacity={0.3} />
    <circle
      cx={x}
      cy={y}
      r={size}
      fill="var(--color-sea)"
      stroke="var(--color-sea-deep)"
      strokeWidth={2.5}
    />
  </>
)
