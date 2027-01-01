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

export function Label({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-1.75 py-px text-xs leading-5 font-semibold whitespace-nowrap ${TONES[tone]}`}
    >
      {children}
    </span>
  )
}
