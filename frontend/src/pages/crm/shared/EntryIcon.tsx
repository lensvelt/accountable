import { ArrowRight, FileText, Mail, Phone } from 'lucide-react'
import type { Entry } from '../../../api/types'

const ICONS = { Note: FileText, Call: Phone, Email: Mail, stage_change: ArrowRight }

export function EntryIcon({ type }: { type: Entry['type'] }) {
  const Icon = ICONS[type]
  const quiet = type === 'stage_change'
  return (
    <span
      className={`grid size-7.5 shrink-0 place-items-center rounded-full ${quiet ? 'bg-gray-pale text-muted' : 'bg-cerulean-pale text-cerulean-deep'}`}
    >
      <Icon size={15} aria-hidden />
    </span>
  )
}
