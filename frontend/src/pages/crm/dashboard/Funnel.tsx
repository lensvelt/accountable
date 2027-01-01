import { useState, type PointerEvent } from 'react'
import type { Dashboard, Stage } from '../../../api/types'
import { HoverCard } from '../../../components/HoverCard'
import { TextVersion } from '../../../components/TextVersion'
import { funnelShape, percentage } from '../../../lib/charts'
import { money, plural, shortMoney } from '../../../lib/format'
import { STAGE_COLOR } from '../../../lib/stages'
import { useGlide } from '../../../lib/useGlide'
import { useWidth } from '../../../lib/useWidth'

const HEIGHT = 236
const TOP = 34
const BODY = HEIGHT - TOP - 30
const MIDDLE = TOP + BODY / 2
/** The least height that the two lines of figures fit inside. */
const ROOM_FOR_FIGURES = 56

/** The figures written on a stage. The other stages are bright, and take dark text. */
const INK_INSIDE: Partial<Record<Stage, string>> = {
  Negotiation: 'fill-white',
  Won: 'fill-on-solid',
}

type FunnelProps = { stages: Dashboard['funnel']; dealsWon: number }

export function Funnel({ stages, dealsWon }: FunnelProps) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const shown = useGlide(stages.map(({ value }) => value))
  const [hot, setHot] = useState<{ index: number; x: number; y: number } | null>(null)

  const first = stages[0].value
  // Heights rise along with the figures, measured against the final value at New.
  const shape = funnelShape(shown, { width, top: TOP, height: BODY * share(shown[0], first) }).map(
    (stage) => ({ ...stage, shift: (BODY * (1 - share(shown[0], first))) / 2 }),
  )

  const below = (index: number) => {
    if (index === stages.length - 1) return `${plural(dealsWon, 'deal')} won`
    const moved = percentage(stages[index + 1].value, stages[index].value)
    return moved === null ? '' : `${moved}% moved on`
  }

  const point = (index: number) => (event: PointerEvent) => {
    const { left, top } = ref.current!.getBoundingClientRect()
    setHot({ index, x: event.clientX - left, y: event.clientY - top })
  }

  return (
    <>
      <div
        ref={ref}
        aria-hidden
        className="relative"
        style={{ height: HEIGHT }}
        onPointerLeave={() => setHot(null)}
      >
        <svg width={width} height={HEIGHT} className="overflow-visible">
          {shape.map(({ x, height, path, shift }, index) => {
            const { stage } = stages[index]
            // Figures that don't fit inside go above, on the panel.
            const inside = (stages[index].value / Math.max(1, first)) * BODY >= ROOM_FOR_FIGURES
            const ink = inside ? (INK_INSIDE[stage] ?? 'fill-midnight') : 'fill-ink'
            const baseline = inside ? MIDDLE + 2 : MIDDLE - height / 2 - 26
            const left = x + (index ? 14 : 2)
            const ofFirst = percentage(stages[index].value, first)
            return (
              <g
                key={stage}
                data-testid={`funnel-${stage}`}
                onPointerEnter={point(index)}
                onPointerMove={point(index)}
                opacity={hot && hot.index !== index ? 0.35 : 1}
                className="transition-opacity duration-150"
              >
                <path
                  d={path}
                  transform={`translate(0 ${shift})`}
                  fill={stage === 'Negotiation' ? 'var(--color-negotiation)' : STAGE_COLOR[stage]}
                />
                {index > 0 && (
                  <path
                    d={`M${x} ${MIDDLE - height / 2 - 1}v${height + 2}`}
                    stroke="var(--color-panel)"
                    strokeWidth={3}
                  />
                )}
                <text x={left} y={16} fontSize={14} className="fill-ink font-[600]">
                  {stage}
                </text>
                <text
                  x={x + 14}
                  y={baseline}
                  fontSize={21}
                  className={`num font-semibold tracking-[-0.06em] ${ink}`}
                >
                  {shortMoney(shown[index])}
                </text>
                <text x={x + 14} y={baseline + 18} fontSize={12} className={`num ${ink}`}>
                  {ofFirst !== null && `${ofFirst}%`}
                </text>
                <text x={left} y={HEIGHT - 4} fontSize={13} className="fill-muted">
                  {below(index)}
                </text>
                <rect x={x} width={width / stages.length} height={HEIGHT} fill="transparent" />
              </g>
            )
          })}
        </svg>
        {hot && (
          <HoverCard
            x={hot.x}
            y={hot.y}
            within={width}
            title={stages[hot.index].stage}
            figure={money(stages[hot.index].value)}
          >
            <span>reached this stage</span>
            {hot.index < stages.length - 1 && (
              <span>{money(stages[hot.index + 1].value)} moved on</span>
            )}
          </HoverCard>
        )}
      </div>
      <TextVersion
        caption="Sales funnel"
        headings={['Stage', 'Value reaching it', 'Share of New', 'What happened next']}
        rows={stages.map(({ stage, value }, index) => {
          const ofFirst = percentage(value, first)
          return [stage, money(value), ofFirst === null ? '' : `${ofFirst}%`, below(index)]
        })}
      />
    </>
  )
}

/** Never more than the whole, which a figure gliding downwards would otherwise pass. */
const share = (part: number, whole: number) => (whole === 0 ? 1 : Math.min(1, part / whole))
