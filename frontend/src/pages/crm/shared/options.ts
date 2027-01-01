import { useMemo } from 'react'
import { useContacts } from '../../../api/contacts'
import { useOrganizations } from '../../../api/organizations'
import type { OptionGroup } from '../../../components/RecordPicker'

/** Organizations to choose from. The website tells two with the same name apart. */
export function useOrganizationOptions() {
  const { data } = useOrganizations()
  return useMemo(
    () =>
      (data ?? []).map(({ id, name, website }) => ({
        id,
        name,
        detail: website?.replace(/^https?:\/\//i, '') ?? null,
      })),
    [data],
  )
}

/** Contacts to choose from, with those at the chosen organization first. */
export function useContactOptions(organizationId: number | null): OptionGroup[] {
  const { data } = useContacts()
  return useMemo(() => {
    const contacts = data ?? []
    const option = ({ id, name, organization_name, job_title }: (typeof contacts)[number]) => ({
      id,
      name,
      detail: [job_title, organization_name].filter(Boolean).join(', ') || null,
    })
    const here = contacts.filter(
      (contact) => organizationId !== null && contact.organization_id === organizationId,
    )
    if (here.length === 0) return [{ options: contacts.map(option) }]
    const elsewhere = contacts.filter((contact) => !here.includes(contact))
    return [
      { heading: `At ${here[0].organization_name}`, options: here.map(option) },
      { heading: 'Everyone else', options: elsewhere.map(option) },
    ]
  }, [data, organizationId])
}
