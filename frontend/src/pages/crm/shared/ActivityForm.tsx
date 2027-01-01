import { useState, type FormEvent } from 'react'
import { ApiError } from '../../../api/client'
import { useAddActivity, type Owner } from '../../../api/activities'
import type { ActivityType } from '../../../api/types'
import { Button } from '../../../components/Button'
import { Choices } from '../../../components/Choices'
import { TextArea, TextField, type FormState } from '../../../components/Field'
import { Panel } from '../../../components/Panel'
import { useToast } from '../../../components/Toast'
import { fromLocalInput, toLocalInput, today } from '../../../lib/format'

export const TYPES: ActivityType[] = ['Note', 'Call', 'Email']

const BLANK = { description: '', follow_up_date: '' }

/** Always open on the page, so logging a call is: choose Call, type, save. */
export function ActivityForm({ owner }: { owner: Owner }) {
  const [type, setType] = useState<ActivityType>('Note')
  const [values, setValues] = useState(BLANK)
  /**
   * Null until someone changes it, which means "now". A box that is part-way through being typed
   * in reports itself as empty, and has to be left alone.
   */
  const [happened, setHappened] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const add = useAddActivity(owner)
  const toast = useToast()

  const now = toLocalInput(new Date())
  const form: FormState<typeof BLANK & { happened_at: string }> = {
    values: { ...values, happened_at: happened ?? now },
    errors,
    set: ({ happened_at, ...changes }) => {
      if (happened_at !== undefined) setHappened(happened_at)
      setValues((current) => ({ ...current, ...changes }))
      const changed = happened_at === undefined ? changes : { ...changes, happened_at }
      setErrors((current) =>
        Object.fromEntries(Object.entries(current).filter(([name]) => !(name in changed))),
      )
    },
  }
  const placed = add.error instanceof ApiError && Object.keys(add.error.fields).length > 0

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (add.isPending) return
    add.mutate(
      {
        type,
        description: values.description,
        follow_up_date: values.follow_up_date || null,
        // An unfinished or emptied time is sent blank, for the server to ask for one.
        ...(happened !== null && { happened_at: fromLocalInput(happened) ?? '' }),
      },
      {
        onSuccess: () => {
          setValues(BLANK)
          setHappened(null)
          setErrors({})
          setType('Note')
          toast(`${type} saved`)
        },
        onError: (error) => setErrors(error instanceof ApiError ? error.fields : {}),
      },
    )
  }

  return (
    <Panel title="Log an activity">
      <form onSubmit={submit} className="space-y-3.5">
        <Choices label="Type" choices={TYPES} value={type} onChange={setType} />
        <TextArea form={form} name="description" label="What happened" rows={3} />
        <div className="flex items-start gap-4">
          <TextField
            form={form}
            name="happened_at"
            label="When it happened"
            type="datetime-local"
            // Not the time now: Chrome forgets a half-typed date when the limit changes.
            // The server refuses a time later today.
            max={`${today()}T23:59`}
            className="w-60"
          />
          <TextField
            form={form}
            name="follow_up_date"
            label="Follow up on"
            type="date"
            className="w-44"
          />
          <Button type="submit" disabled={add.isPending} className="mt-6 ml-auto">
            Save {type.toLowerCase()}
          </Button>
        </div>
        {add.error && !placed && (
          <p role="alert" className="text-sm font-medium text-raspberry-deep">
            {add.error.message}
          </p>
        )}
      </form>
    </Panel>
  )
}
