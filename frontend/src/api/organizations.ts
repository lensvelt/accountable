import { useQuery } from '@tanstack/react-query'
import { request } from './client'
import { useRemove, useSave } from './save'
import type { Organization, OrganizationImpact, OrganizationPage } from './types'

export type OrganizationFields = Partial<
  Pick<Organization, 'name' | 'website' | 'industry' | 'notes'>
>

export const useOrganizations = () =>
  useQuery({
    queryKey: ['organizations'],
    queryFn: () => request<Organization[]>('GET', '/organizations'),
  })

export const useOrganization = (id: number) =>
  useQuery({
    queryKey: ['organizations', id],
    queryFn: () => request<OrganizationPage>('GET', `/organizations/${id}`),
  })

export const useOrganizationImpact = (id: number) =>
  useQuery({
    queryKey: ['organizations', id, 'delete-impact'],
    queryFn: () => request<OrganizationImpact>('GET', `/organizations/${id}/delete-impact`),
    gcTime: 0,
  })

export const useSaveOrganization = (id?: number) =>
  useSave((fields: OrganizationFields) =>
    id === undefined
      ? request<OrganizationPage>('POST', '/organizations', fields)
      : request<OrganizationPage>('PATCH', `/organizations/${id}`, fields),
  )

export const useDeleteOrganization = () =>
  useRemove('organizations', (id) => request('DELETE', `/organizations/${id}`))
