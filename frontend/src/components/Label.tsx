import type { ReactNode } from 'react'

const TONES = {
  sea: 'bg-sea-pale text-sea-deep',
  marigold: 'bg-marigold-pale text-marigold-deep',
  coral: 'bg-coral-pale text-coral-deep',
  cerulean: 'bg-cerulean-pale text-cerulean-deep',
  midnight: 'bg-midnight text-white',
  gray: 'bg-gray-pale text-muted',
  raspberry: 'bg-raspberry-pale text-raspberry-deep',
}

export type Tone = keyof typeof TONES

type LabelProps = { tone: Tone; size?: 'text-xs' | 'text-[13px]'; children: ReactNode }

export function Label({ tone, size = 'text-xs', children }: LabelProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-1.75 py-px leading-[1.45] font-semibold whitespace-nowrap ${size} ${TONES[tone]}`}
    >
      {children}
    </span>
  )
}
