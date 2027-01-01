import { useMemo, useState } from 'react'
import { useOrganizations, useSaveOrganization } from '../../../api/organizations'
import type { Organization } from '../../../api/types'
import { TextArea, TextField } from '../../../components/Field'
import { changedFields, FormDialog } from '../../../components/FormDialog'

type OrganizationFormProps = { organization?: Organization; onClose: () => void }

export function OrganizationForm({ organization, onClose }: OrganizationFormProps) {
  const organizations = useOrganizations()
  const { mutateAsync } = useSaveOrganization(organization?.id)
  const industries = useMemo(() => {
    const used = (organizations.data ?? []).flatMap(({ industry }) => industry ?? [])
    return [...new Set(used)].sort()
  }, [organizations.data])

  // Kept as it was when the form opened, so only what is changed here gets sent.
  const [initial] = useState({
    name: organization?.name ?? '',
    website: organization?.website ?? '',
    industry: organization?.industry ?? '',
    notes: organization?.notes ?? '',
  })
  return (
    <FormDialog
      title={organization ? 'Edit organization' : 'Add organization'}
      saveLabel="Save organization"
      savedMessage="Organization saved"
      initial={initial}
      save={(values) => mutateAsync(organization ? changedFields(values, initial) : values)}
      onClose={onClose}
    >
      {(form) => (
        <>
          <TextField form={form} name="name" label="Name" required className="col-span-2" />
          <TextField form={form} name="website" label="Website" />
          <TextField form={form} name="industry" label="Industry" suggestions={industries} />
          <TextArea form={form} name="notes" label="Notes" className="col-span-2" />
        </>
      )}
    </FormDialog>
  )
}
