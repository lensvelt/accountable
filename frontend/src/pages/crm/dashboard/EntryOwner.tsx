import { Link } from 'react-router'
import type { Entry } from '../../../api/types'

/** The deal or contact an entry belongs to, as a link. */
export function EntryOwner({ entry, withOrganization }: { entry: Entry; withOrganization?: boolean }) {
  const [to, name] =
    entry.deal_id === null
      ? [`/contacts/${entry.contact_id}`, entry.contact_name]
      : [`/deals/${entry.deal_id}`, entry.deal_name]
  return (
    <>
      <Link to={to} className="rounded underline decoration-mist underline-offset-2 hover:text-cerulean-deep hover:decoration-current">
        {name}
      </Link>
      {withOrganization && entry.organization_name && `, ${entry.organization_name}`}
    </>
  )
}
