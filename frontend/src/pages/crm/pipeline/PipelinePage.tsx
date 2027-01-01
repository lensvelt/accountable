import { Plus } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useMoves, usePipeline } from '../../../api/pipeline'
import type { Stage } from '../../../api/types'
import { Button } from '../../../components/Button'
import { Loaded } from '../../../components/Loaded'
import { Page } from '../../../components/Page'
import { useToast } from '../../../components/Toast'
import { money, moneyFromCents } from '../../../lib/format'
import { DealForm } from '../deals/DealForm'
import { Board } from './Board'

export function PipelinePage() {
  const [held, setHeld] = useState(false)
  const [adding, setAdding] = useState<Stage | null>(null)
  const { move, saving } = useMoves(useToast())
  const pipeline = usePipeline(held || saving)
  const add = useCallback((stage: Stage) => setAdding(stage), [])
  const open = pipeline.data?.open

  return (
    <Page
      title="Pipeline"
      className="-mb-3 flex h-[calc(100vh-48px)] flex-col"
      summary={
        <p className="mt-0.5 min-h-[1.45em] text-muted" data-testid="open-totals">
          {open && (
            <>
              <b className="num font-semibold text-midnight">{money(open.value)}</b> open,{' '}
              <b className="num font-semibold text-midnight">
                {moneyFromCents(open.expected_cents)}
              </b>{' '}
              expected revenue
            </>
          )}
        </p>
      }
      action={
        <Button onClick={() => setAdding('New')}>
          <Plus size={18} aria-hidden />
          Add deal
        </Button>
      }
    >
      <Loaded query={pipeline}>
        {(data) => <Board pipeline={data} onMove={move} onAdd={add} onHold={setHeld} />}
      </Loaded>
      {adding && <DealForm start={{ stage: adding }} onClose={() => setAdding(null)} />}
    </Page>
  )
}
