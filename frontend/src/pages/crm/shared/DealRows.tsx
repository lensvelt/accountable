import { Link } from 'react-router'
import type { Deal } from '../../../api/types'
import { formatDate, money } from '../../../lib/format'
import { textLink } from './Details'
import { LateLabel, StageLabel } from './labels'

type DealRowsProps = {
  deals: Deal[]
  /** Names each deal's organization. */ showOrganization?: boolean
}

export function DealRows({ deals, showOrganization }: DealRowsProps) {
  return (
    <ul className="-mx-2">
      {deals.map((deal) => (
        <li key={deal.id} className="rounded-lg px-2 py-2.5 odd:bg-page/60">
          <div className="flex items-baseline justify-between gap-3">
            <Link to={`/deals/${deal.id}`} className={`${textLink} min-w-0 wrap-anywhere`}>
              {deal.name}
            </Link>
            <span className="num font-semibold">{money(deal.value)}</span>
          </div>
          {showOrganization && deal.organization_name && (
            <p className="text-sm text-muted">{deal.organization_name}</p>
          )}
          <div className="mt-1 flex items-center gap-1.5">
            <StageLabel stage={deal.stage} />
            {deal.late && <LateLabel />}
            <span className="num ml-auto text-sm text-muted">{formatDate(deal.close_date)}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}
