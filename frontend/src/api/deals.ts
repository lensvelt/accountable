import { useQuery } from '@tanstack/react-query'
import { request } from './client'
import { useRemove, useSave } from './save'
import type { Deal, DealImpact } from './types'

/** Numbers may be sent as typed, so the server can say what is wrong with them. */
export type DealFields = Partial<
  Pick<Deal, 'name' | 'organization_id' | 'main_contact_id' | 'stage' | 'close_date'> & {
    value: number | string | null
    probability: number | string | null
  }
>

export const useDeals = () =>
  useQuery({ queryKey: ['deals'], queryFn: () => request<Deal[]>('GET', '/deals') })

export const useDeal = (id: number) =>
  useQuery({ queryKey: ['deals', id], queryFn: () => request<Deal>('GET', `/deals/${id}`) })

export const useDealImpact = (id: number) =>
  useQuery({
    queryKey: ['deals', id, 'delete-impact'],
    queryFn: () => request<DealImpact>('GET', `/deals/${id}/delete-impact`),
    gcTime: 0,
  })

export const useSaveDeal = (id?: number) =>
  useSave((fields: DealFields) =>
    id === undefined
      ? request<Deal>('POST', '/deals', fields)
      : request<Deal>('PATCH', `/deals/${id}`, fields),
  )

export const useDeleteDeal = () => useRemove('deals', (id) => request('DELETE', `/deals/${id}`))
