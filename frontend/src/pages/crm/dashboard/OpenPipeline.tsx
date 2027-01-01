import { useState, type PointerEvent } from 'react'
import type { Dashboard, Stage } from '../../../api/types'
import { HoverCard } from '../../../components/HoverCard'
import { TextVersion } from '../../../components/TextVersion'
import { money, moneyFromCents, plural, shortMoney } from '../../../lib/format'
import { STAGE_COLOR } from '../../../lib/stages'
import { useGlide } from '../../../lib/useGlide'
import { useWidth } from '../../../lib/useWidth'

const PALE: Partial<Record<Stage, string>> = {
  New: 'bg-sea-pale',
  Qualified: 'bg-marigold-pale',
  Proposal: 'bg-coral-pale',
  Negotiation: 'bg-cerulean-pale',
}

export function OpenPipeline({ stages }: { stages: Dashboard['open_stages'] }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const values = useGlide(stages.map(({ value }) => value))
  const expected = useGlide(stages.map(({ expected_cents }) => expected_cents / 100))
  const [hot, setHot] = useState<{ index: number; x: number; y: number } | null>(null)
  const largest = Math.max(1, ...stages.map(({ value }) => value))

  const point = (index: number) => (event: PointerEvent) => {
    const { left, top } = ref.current!.getBoundingClientRect()
    setHot({ index, x: event.clientX - left, y: event.clientY - top })
  }

  return (
    <>
      <div ref={ref} aria-hidden className="relative" onPointerLeave={() => setHot(null)}>
        {stages.map(({ stage, count }, index) => (
          <div
            key={stage}
            data-testid={`open-${stage}`}
            onPointerEnter={point(index)}
            onPointerMove={point(index)}
            className={`py-1.75 transition-opacity duration-150 ${hot && hot.index !== index ? 'opacity-35' : ''}`}
          >
            <div className="mb-1.5 flex justify-between text-sm">
              <span>
                <b className="font-semibold">{stage}</b>{' '}
                <span className="text-muted">{plural(count, 'deal')}</span>
              </span>
              <span className="num">
                <b className="font-semibold">{shortMoney(expected[index])}</b>{' '}
                <span className="text-muted">of {shortMoney(values[index])}</span>
              </span>
            </div>
            <div
              className={`h-3.5 overflow-hidden rounded-full ${PALE[stage]}`}
              style={{ width: `${(values[index] / largest) * 100}%` }}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${values[index] ? (expected[index] / values[index]) * 100 : 0}%`,
                  background: STAGE_COLOR[stage],
                }}
              />
            </div>
          </div>
        ))}
        {hot && <StageCard {...stages[hot.index]} x={hot.x} y={hot.y} within={width} />}
      </div>
      <TextVersion
        caption="Open pipeline"
        headings={['Stage', 'Deals', 'Total value', 'Expected revenue']}
        rows={stages.map(({ stage, count, value, expected_cents }) => [
          stage,
          String(count),
          money(value),
          moneyFromCents(expected_cents),
        ])}
      />
    </>
  )
}

type StageCardProps = Dashboard['open_stages'][number] & { x: number; y: number; within: number }

const StageCard = ({ stage, count, value, expected_cents, ...place }: StageCardProps) => (
  <HoverCard
    {...place}
    title={`${stage}, ${plural(count, 'open deal')}`}
    figure={moneyFromCents(expected_cents)}
  >
    <span>expected of {money(value)}</span>
  </HoverCard>
)
