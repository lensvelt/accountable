import { useDeleteOrganization, useOrganizationImpact } from '../../../api/organizations'
import type { Organization } from '../../../api/types'
import { DeleteDialog } from '../../../components/DeleteDialog'
import { organizationWarning } from '../shared/warnings'

type Props = { record: Organization; onClose: () => void; onDeleted?: () => void }

export function DeleteOrganization({ record, ...rest }: Props) {
  return (
    <DeleteDialog
      id={record.id}
      name={record.name}
      kind="organization"
      impact={useOrganizationImpact(record.id)}
      warning={organizationWarning}
      remove={useDeleteOrganization()}
      {...rest}
    />
  )
}
