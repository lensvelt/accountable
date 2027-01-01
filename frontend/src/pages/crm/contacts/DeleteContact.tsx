import { useContactImpact, useDeleteContact } from '../../../api/contacts'
import type { Contact } from '../../../api/types'
import { DeleteDialog } from '../../../components/DeleteDialog'
import { contactWarning } from '../shared/warnings'

type Props = { record: Contact; onClose: () => void; onDeleted?: () => void }

export function DeleteContact({ record, ...rest }: Props) {
  return (
    <DeleteDialog
      id={record.id}
      name={record.name}
      kind="contact"
      impact={useContactImpact(record.id)}
      warning={contactWarning}
      remove={useDeleteContact()}
      {...rest}
    />
  )
}
