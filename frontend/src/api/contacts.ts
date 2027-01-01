import { useQuery } from '@tanstack/react-query'
import { request } from './client'
import { useRemove, useSave } from './save'
import type { Contact, ContactImpact, ContactPage } from './types'

export type ContactFields = Partial<
  Pick<Contact, 'name' | 'email' | 'phone' | 'job_title' | 'organization_id' | 'status'>
>

export const useContacts = () =>
  useQuery({ queryKey: ['contacts'], queryFn: () => request<Contact[]>('GET', '/contacts') })

export const useContact = (id: number) =>
  useQuery({
    queryKey: ['contacts', id],
    queryFn: () => request<ContactPage>('GET', `/contacts/${id}`),
  })

export const useContactImpact = (id: number) =>
  useQuery({
    queryKey: ['contacts', id, 'delete-impact'],
    queryFn: () => request<ContactImpact>('GET', `/contacts/${id}/delete-impact`),
    gcTime: 0,
  })

export const useSaveContact = (id?: number) =>
  useSave((fields: ContactFields) =>
    id === undefined
      ? request<ContactPage>('POST', '/contacts', fields)
      : request<ContactPage>('PATCH', `/contacts/${id}`, fields),
  )

export const useDeleteContact = () =>
  useRemove('contacts', (id) => request('DELETE', `/contacts/${id}`))
