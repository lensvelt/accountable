import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useBeforeUnload, useBlocker } from 'react-router'
import { ApiError } from '../api/client'
import { Button, IconButton } from './Button'
import { ConfirmDialog } from './ConfirmDialog'
import type { FormState } from './Field'
import { useToast } from './Toast'

type FormDialogProps<Values extends object> = {
  title: string
  saveLabel: string
  /** Shown briefly once it is saved, such as "Contact saved". */
  savedMessage: string
  initial: Values
  /** Sends what was typed. If it fails, the form stays open with everything still in it. */
  save: (values: Values) => Promise<unknown>
  onClose: () => void
  children: (form: FormState<Values>) => ReactNode
}

/** The fields that differ from how they started. */
export function changedFields<Values extends object>(
  values: Values,
  initial: Values,
): Partial<Values> {
  const changed = Object.entries(values).filter(
    ([name, value]) => value !== initial[name as keyof Values],
  )
  return Object.fromEntries(changed) as Partial<Values>
}

export function FormDialog<Values extends object>(props: FormDialogProps<Values>) {
  const { title, saveLabel, savedMessage, initial, save, onClose, children } = props
  const [started] = useState(initial)
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [problem, setProblem] = useState<string | null>(null)
  const [attempts, setAttempts] = useState(0)
  const [saving, setSaving] = useState(false)
  const [asking, setAsking] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const toast = useToast()

  const unsaved = Object.keys(changedFields(values, started)).length > 0
  const leaving = useBlocker(unsaved)
  useBeforeUnload((event) => {
    if (unsaved) event.preventDefault()
  })

  // After each failed save, go to the first field that needs correcting.
  useEffect(() => {
    if (attempts) form.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()
  }, [attempts])

  const set = (changes: Partial<Values>) => {
    setValues((current) => ({ ...current, ...changes }))
    const left = Object.entries(errors).filter(([name]) => !(name in changes))
    setErrors(Object.fromEntries(left))
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    // A form inside a portal still passes events up to the form that opened it.
    event.stopPropagation()
    if (saving) return
    setSaving(true)
    try {
      await save(values)
    } catch (error) {
      const fields = error instanceof ApiError ? error.fields : {}
      // A message about something this form doesn't show still has to be seen.
      const unplaced = Object.keys(fields).filter((name) => !(name in values))
      const message = error instanceof Error ? error.message : 'This could not be saved.'
      const placed = Object.keys(fields).length > 0
      setErrors(fields)
      setProblem(placed ? unplaced.map((name) => fields[name]).join(' ') : message)
      setAttempts((count) => count + 1)
      setSaving(false)
      return
    }
    toast(savedMessage)
    onClose()
  }

  const close = () => (unsaved ? setAsking(true) : onClose())

  return (
    <Dialog.Root open onOpenChange={(open) => !open && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-20 animate-appear bg-midnight/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-20 flex max-h-[calc(100vh-48px)] w-[560px] -translate-1/2 animate-appear flex-col rounded-panel bg-white shadow-float"
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            const first = form.current?.querySelector<HTMLInputElement>('input, textarea, button')
            first?.focus()
            first?.select?.()
          }}
        >
          <div className="flex items-center justify-between px-6 pt-5 pb-3">
            <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
            <IconButton label="Close" onClick={close}>
              <X size={18} aria-hidden />
            </IconButton>
          </div>
          <form ref={form} onSubmit={submit} className="flex min-h-0 flex-col">
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 overflow-y-auto px-6 py-1">
              {children({ values, errors, set })}
            </div>
            <div className="flex items-center justify-end gap-2 px-6 pt-4 pb-5">
              {problem && (
                <p role="alert" className="mr-auto text-sm font-medium text-raspberry-deep">
                  {problem}
                </p>
              )}
              <Button look="secondary" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saveLabel}
              </Button>
            </div>
          </form>
          {(asking || leaving.state === 'blocked') && (
            <ConfirmDialog
              title="Close without saving?"
              cancelLabel="Keep editing"
              confirmLabel="Discard changes"
              onCancel={() => {
                setAsking(false)
                leaving.reset?.()
              }}
              onConfirm={() => {
                onClose()
                leaving.proceed?.()
              }}
            >
              <p>What you typed will be lost.</p>
            </ConfirmDialog>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
