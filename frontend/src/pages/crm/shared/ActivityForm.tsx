import { useState, type FormEvent } from 'react'
import { ApiError } from '../../../api/client'
import { useAddActivity, type Owner } from '../../../api/activities'
import type { ActivityType } from '../../../api/types'
import { Button } from '../../../components/Button'
import { Choices } from '../../../components/Choices'
import { TextArea, TextField, type FormState } from '../../../components/Field'
import { Panel } from '../../../components/Panel'
import { useToast } from '../../../components/Toast'
import { fromLocalInput, toLocalInput } from '../../../lib/format'

export const TYPES: ActivityType[] = ['Note', 'Call', 'Email']

/** `happened_at` is blank until someone changes it, which means "now". */
const BLANK = { description: '', happened_at: '', follow_up_date: '' }

/** Always open on the page, so logging a call is: choose Call, type, save. */
export function ActivityForm({ owner }: { owner: Owner }) {
  const [type, setType] = useState<ActivityType>('Note')
  const [values, setValues] = useState(BLANK)
  const add = useAddActivity(owner)
  const toast = useToast()

  const now = toLocalInput(new Date())
  const errors = add.error instanceof ApiError ? add.error.fields : {}
  const form: FormState<typeof BLANK> = {
    values: { ...values, happened_at: values.happened_at || now },
    errors,
    set: (changes) => setValues((current) => ({ ...current, ...changes })),
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (add.isPending) return
    const happened = fromLocalInput(values.happened_at)
    add.mutate(
      {
        type,
        description: values.description,
        follow_up_date: values.follow_up_date || null,
        ...(happened && { happened_at: happened }),
      },
      {
        onSuccess: () => {
          setValues(BLANK)
          setType('Note')
          toast(`${type} saved`)
        },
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
            max={now}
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
        {add.error && Object.keys(errors).length === 0 && (
          <p role="alert" className="text-sm font-medium text-raspberry-deep">
            {add.error.message}
          </p>
        )}
      </form>
    </Panel>
  )
}
