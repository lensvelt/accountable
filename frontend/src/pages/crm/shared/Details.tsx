import type { ReactNode } from 'react'

/** A record's details. An unknown value is left blank. */
export function Details({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className="space-y-3.5">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="min-h-5.5 whitespace-pre-wrap wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export const textLink = 'rounded font-medium text-cerulean-deep hover:underline'
