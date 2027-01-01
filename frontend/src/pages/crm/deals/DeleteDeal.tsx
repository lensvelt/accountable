import { useDealImpact, useDeleteDeal } from '../../../api/deals'
import type { Deal } from '../../../api/types'
import { DeleteDialog } from '../../../components/DeleteDialog'
import { dealWarning } from '../shared/warnings'

type Props = { record: Deal; onClose: () => void; onDeleted?: () => void }

export function DeleteDeal({ record, ...rest }: Props) {
  return (
    <DeleteDialog
      id={record.id}
      name={record.name}
      kind="deal"
      impact={useDealImpact(record.id)}
      warning={dealWarning}
      remove={useDeleteDeal()}
      {...rest}
    />
  )
}
