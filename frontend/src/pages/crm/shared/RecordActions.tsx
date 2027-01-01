import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '../../../components/Button'

/** The Edit and Delete buttons at the top of a record's page. */
export function RecordActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <>
      <Button look="secondary" onClick={onEdit}>
        <Pencil size={16} aria-hidden />
        Edit
      </Button>
      <Button look="secondary" onClick={onDelete}>
        <Trash2 size={16} aria-hidden />
        Delete
      </Button>
    </>
  )
}
