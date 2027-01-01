import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query'
import { ConfirmDialog } from './ConfirmDialog'
import { useToast } from './Toast'

type DeleteDialogProps<Impact> = {
  id: number
  /** What it is called in the question, such as a contact's name or "this call". */
  name: string
  /** What kind of record it is, such as "contact". */
  kind: string
  impact: Pick<UseQueryResult<Impact>, 'data' | 'error'>
  /** What will happen to linked records, one sentence or more to a line. */
  warning: (impact: Impact) => string[]
  remove: UseMutationResult<void, Error, number>
  onClose: () => void
  onDeleted?: () => void
}

export function DeleteDialog<Impact>(props: DeleteDialogProps<Impact>) {
  const { id, name, kind, impact, warning, remove, onClose, onDeleted } = props
  const toast = useToast()
  const problem = remove.error ?? impact.error

  const confirm = () =>
    remove.mutate(id, {
      onSuccess: () => {
        toast(`${kind[0].toUpperCase()}${kind.slice(1)} deleted`)
        onClose()
        onDeleted?.()
      },
    })

  return (
    <ConfirmDialog
      title={`Delete ${name}?`}
      cancelLabel="Cancel"
      confirmLabel={`Delete ${kind}`}
      // The warning comes first, so nobody can agree to something they haven't been told.
      confirmDisabled={impact.data === undefined || remove.isPending}
      onCancel={onClose}
      onConfirm={confirm}
    >
      {impact.data !== undefined && warning(impact.data).map((line) => <p key={line}>{line}</p>)}
      {problem && (
        <p role="alert" className="font-medium text-raspberry-deep">
          {problem.message}
        </p>
      )}
    </ConfirmDialog>
  )
}
