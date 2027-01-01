import { useState } from 'react'
import { useSaveContact } from '../../../api/contacts'
import type { Contact, Status } from '../../../api/types'
import { SelectField, TextField } from '../../../components/Field'
import { changedFields, FormDialog } from '../../../components/FormDialog'
import { RecordPicker } from '../../../components/RecordPicker'
import { STATUSES } from '../../../lib/stages'
import { useOrganizationOptions } from '../shared/options'

type ContactFormProps = {
  contact?: Contact
  /** What to fill in when adding from another record's page. */
  start?: Partial<Pick<Contact, 'organization_id'>>
  onClose: () => void
}

export function ContactForm({ contact, start, onClose }: ContactFormProps) {
  const { mutateAsync } = useSaveContact(contact?.id)
  const organizations = useOrganizationOptions()
  // Kept as it was when the form opened, so only what is changed here gets sent.
  const [initial] = useState({
    name: contact?.name ?? '',
    job_title: contact?.job_title ?? '',
    organization_id: contact?.organization_id ?? start?.organization_id ?? null,
    email: contact?.email ?? '',
    phone: contact?.phone ?? '',
    status: (contact?.status ?? 'Lead') as Status,
  })
  return (
    <FormDialog
      title={contact ? 'Edit contact' : 'Add contact'}
      saveLabel="Save contact"
      savedMessage="Contact saved"
      initial={initial}
      save={(values) => mutateAsync(contact ? changedFields(values, initial) : values)}
      onClose={onClose}
    >
      {(form) => (
        <>
          <TextField form={form} name="name" label="Name" required className="col-span-2" />
          <RecordPicker
            label="Organization"
            noun="organization"
            groups={[{ options: organizations }]}
            value={form.values.organization_id}
            onChange={(organization_id) => form.set({ organization_id })}
            error={form.errors.organization_id}
          />
          <TextField form={form} name="job_title" label="Job title" />
          <TextField form={form} name="email" label="Email" />
          <TextField form={form} name="phone" label="Phone" />
          <SelectField form={form} name="status" label="Status" options={STATUSES} />
        </>
      )}
    </FormDialog>
  )
}
