import { Check } from 'lucide-react'
import type { Stage, Status } from '../../../api/types'
import { Label } from '../../../components/Label'
import { STAGE_TONE, STATUS_TONE } from '../../../lib/stages'

export const StageLabel = ({ stage }: { stage: Stage }) => (
  <Label tone={STAGE_TONE[stage]}>
    {stage === 'Won' && <Check size={12} strokeWidth={3} aria-hidden />}
    {stage}
  </Label>
)

export const StatusLabel = ({ status }: { status: Status }) => (
  <Label tone={STATUS_TONE[status]}>{status}</Label>
)

export const LateLabel = () => <Label tone="raspberry">Late</Label>
