import { AlertDialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { Button } from './Button'

type ConfirmDialogProps = {
  title: string
  children: ReactNode
  cancelLabel: string
  confirmLabel: string
  confirmDisabled?: boolean
  onCancel: () => void
  onConfirm: () => void
}

/** Asks before something that can't be undone. The safe choice is selected first. */
export function ConfirmDialog(props: ConfirmDialogProps) {
  return (
    <AlertDialog.Root open onOpenChange={(open) => !open && props.onCancel()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-30 animate-appear bg-midnight/40" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-30 w-[440px] -translate-1/2 animate-appear rounded-panel bg-white p-6 shadow-float">
          <AlertDialog.Title className="text-lg font-semibold wrap-anywhere">
            {props.title}
          </AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="mt-2 min-h-5.5 space-y-2 text-muted">{props.children}</div>
          </AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button look="secondary">{props.cancelLabel}</Button>
            </AlertDialog.Cancel>
            <Button look="danger" disabled={props.confirmDisabled} onClick={props.onConfirm}>
              {props.confirmLabel}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
