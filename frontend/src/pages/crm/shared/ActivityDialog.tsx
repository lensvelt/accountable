import { useEditActivity, type ActivityFields } from '../../../api/activities'
import type { ActivityType, Entry } from '../../../api/types'
import { Choices } from '../../../components/Choices'
import { TextArea, TextField } from '../../../components/Field'
import { changedFields, FormDialog } from '../../../components/FormDialog'
import { fromLocalInput, toLocalInput } from '../../../lib/format'
import { TYPES } from './ActivityForm'

export function ActivityDialog({ activity, onClose }: { activity: Entry; onClose: () => void }) {
  const edit = useEditActivity()
  const initial = {
    type: activity.type as ActivityType,
    description: activity.description,
    happened_at: toLocalInput(new Date(activity.happened_at)),
    follow_up_date: activity.follow_up_date ?? '',
  }

  const save = (values: typeof initial) => {
    const { happened_at, follow_up_date, ...rest } = changedFields(values, initial)
    const fields: ActivityFields = { ...rest }
    if (happened_at !== undefined) {
      // A blank time is sent as it is, for the server to ask for one.
      fields.happened_at = fromLocalInput(happened_at) ?? ''
    }
    if (follow_up_date !== undefined) fields.follow_up_date = follow_up_date || null
    return edit.mutateAsync({ id: activity.id, ...fields })
  }

  return (
    <FormDialog
      title={`Edit ${activity.type.toLowerCase()}`}
      saveLabel="Save activity"
      savedMessage="Activity saved"
      initial={initial}
      save={save}
      onClose={onClose}
    >
      {(form) => (
        <>
          <div className="col-span-2">
            <Choices
              label="Type"
              choices={TYPES}
              value={form.values.type}
              onChange={(type) => form.set({ type })}
            />
          </div>
          <TextArea
            form={form}
            name="description"
            label="What happened"
            className="col-span-2"
            required
          />
          <TextField
            form={form}
            name="happened_at"
            label="When it happened"
            type="datetime-local"
            required
          />
          <TextField form={form} name="follow_up_date" label="Follow up on" type="date" />
        </>
      )}
    </FormDialog>
  )
}
