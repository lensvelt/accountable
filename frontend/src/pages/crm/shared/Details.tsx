import type { ReactNode } from 'react'
import type { History } from '../../../api/types'
import { formatMomentsDate } from '../../../lib/format'

type DetailsProps = { rows: [label: string, value: ReactNode][]; history: History }

/** A record's details, then who added it. An unknown value is left blank. */
export function Details({ rows, history }: DetailsProps) {
  return (
    <>
      <dl className="space-y-3.5">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="min-h-5.5 whitespace-pre-wrap wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 space-y-0.5 text-[13px] wrap-anywhere text-muted">
        <WhoAndWhen what="Added by" name={history.created_by_name} moment={history.created_at} />
        {history.updated_by_name && (
          <WhoAndWhen
            what="Last changed by"
            name={history.updated_by_name}
            moment={history.updated_at}
          />
        )}
      </div>
    </>
  )
}

const WhoAndWhen = (props: { what: string; name: string; moment: string }) => (
  <p>
    {props.what} {props.name}, <span className="num">{formatMomentsDate(props.moment)}</span>
  </p>
)

export const textLink = 'rounded font-medium text-link hover:underline'
