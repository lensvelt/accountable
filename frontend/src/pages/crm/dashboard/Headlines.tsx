import type { ReactNode } from 'react'
import type { Dashboard } from '../../../api/types'
import { smoothPath } from '../../../lib/charts'
import { money, plural, shortMoney } from '../../../lib/format'
import { STAGE_COLOR } from '../../../lib/stages'
import { useGlide } from '../../../lib/useGlide'

/** From here on, full figures no longer fit beside the small graphic. */
const LONG_FIGURE = 10_000_000

export function Headlines({ data: { months, open, open_stages } }: { data: Dashboard }) {
  const now = months[months.length - 1]
  const before = months[months.length - 2]
  const expected = open.expected_cents / 100
  return (
    <div className="mb-4 grid grid-cols-4 gap-4">
      <Tile
        title="Revenue won this month"
        figure={now.revenue}
        note={`${money(before.revenue)} last month`}
      >
        <TrendLine values={months.map(({ revenue }) => revenue)} />
      </Tile>
      <Tile
        title="Deals won this month"
        figure={now.deals}
        count
        note={`${before.deals} last month`}
      >
        <MiniBars values={months.slice(-8).map(({ deals }) => deals)} />
      </Tile>
      <Tile title="Open pipeline" figure={open.value} note={plural(open.count, 'open deal')}>
        <SplitBar stages={open_stages} />
      </Tile>
      <Tile title="Expected revenue" figure={expected} note="Value times probability">
        <ShareRing share={open.value === 0 ? 0 : expected / open.value} />
      </Tile>
    </div>
  )
}

type TileProps = {
  title: string
  figure: number
  count?: boolean
  note: string
  children: ReactNode
}

function Tile({ title, figure, count, note, children }: TileProps) {
  const [shown] = useGlide([figure])
  const format = count ? (value: number) => plural(Math.round(value), '', '').trim() : money
  const text = !count && figure >= LONG_FIGURE ? shortMoney(shown) : format(shown)
  return (
    <section
      aria-label={title}
      className="relative rounded-panel bg-white px-5 py-4.5 whitespace-nowrap shadow-panel"
    >
      <h2>{title}</h2>
      <p
        className="num my-0.75 text-[clamp(22px,calc(3.125vw-18px),27px)] leading-tight font-[600] tracking-[-0.06em]"
        title={format(figure)}
        data-testid="figure"
      >
        {text}
      </p>
      <p>
        <span className="text-[13px] text-muted">{note}</span>
      </p>
      <div
        aria-hidden
        className="absolute top-1/2 right-4.5 w-[clamp(60px,calc(12.5vw-100px),92px)] -translate-y-1/2"
      >
        {children}
      </div>
    </section>
  )
}

const WIDTH = 92
const graphic = { viewBox: `0 0 ${WIDTH} 40`, className: 'block w-full overflow-visible' }

function TrendLine({ values }: { values: number[] }) {
  const shown = useGlide(values)
  const most = Math.max(1, ...values)
  const points = shown.map((value, index): [number, number] => [
    3 + (index * 83) / (values.length - 1),
    36 - (value / most) * 30,
  ])
  const [x, y] = points.at(-1)!
  return (
    <svg {...graphic}>
      <path
        d={smoothPath(points)}
        fill="none"
        stroke="var(--color-sea-deep)"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={x}
        cy={y}
        r={4}
        fill="var(--color-sea)"
        stroke="var(--color-sea-deep)"
        strokeWidth={2}
      />
    </svg>
  )
}

function MiniBars({ values }: { values: number[] }) {
  const shown = useGlide(values)
  const most = Math.max(1, ...values)
  return (
    <svg {...graphic}>
      {shown.map((value, index) => {
        const height = Math.max(4, (value / most) * 36)
        const current = index === values.length - 1
        return (
          <rect
            key={index}
            x={index * 12}
            y={40 - height}
            width={7}
            height={height}
            rx={3.5}
            fill={current ? 'var(--color-sea-deep)' : 'var(--color-sea)'}
          />
        )
      })}
    </svg>
  )
}

function SplitBar({ stages }: { stages: Dashboard['open_stages'] }) {
  const shown = useGlide(stages.map(({ value }) => value))
  const total = stages.reduce((sum, { value }) => sum + value, 0)
  const widths = shown.map((value) => (total === 0 ? 0 : (value / total) * (WIDTH + 3)))
  return (
    <svg {...graphic}>
      {stages.map(({ stage }, index) => {
        const x = widths.slice(0, index).reduce((sum, width) => sum + width, 0)
        return (
          <rect
            key={stage}
            x={x}
            y={13}
            width={Math.max(0, widths[index] - 3)}
            height={14}
            rx={4}
            fill={STAGE_COLOR[stage]}
          />
        )
      })}
    </svg>
  )
}

function ShareRing({ share }: { share: number }) {
  const [shown] = useGlide([share])
  const circle = { r: 19, fill: 'none', strokeWidth: 7 }
  const around = 2 * Math.PI * circle.r
  return (
    <svg viewBox={`0 0 ${WIDTH} 48`} className="block w-full overflow-visible">
      <g transform="translate(66 24)">
        <circle {...circle} stroke="var(--color-sea-pale)" />
        {shown > 0 && (
          <circle
            {...circle}
            stroke="var(--color-sea)"
            strokeLinecap="round"
            strokeDasharray={`${around * shown} ${around}`}
            transform="rotate(-90)"
          />
        )}
        <text y={4} textAnchor="middle" fontSize={11} className="num fill-midnight font-semibold">
          {Math.round(shown * 100)}%
        </text>
      </g>
    </svg>
  )
}
