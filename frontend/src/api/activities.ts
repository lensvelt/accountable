import { useQuery } from '@tanstack/react-query'
import { request } from './client'
import { useRemove, useSave } from './save'
import type { Entry } from './types'

/** An activity belongs to exactly one contact or one deal. */
export type Owner = { contact_id: number } | { deal_id: number }

export type ActivityFields = Partial<
  Pick<Entry, 'type' | 'description' | 'happened_at' | 'follow_up_date' | 'done'>
>

export const useTimeline = (kind: 'contacts' | 'deals', id: number) =>
  useQuery({
    queryKey: [kind, id, 'timeline'],
    queryFn: () => request<Entry[]>('GET', `/${kind}/${id}/timeline`),
  })

export const useAddActivity = (owner: Owner) =>
  useSave((fields: ActivityFields) =>
    request<Entry>('POST', '/activities', { ...fields, ...owner }),
  )

export const useEditActivity = () =>
  useSave(({ id, ...fields }: ActivityFields & { id: number }) =>
    request<Entry>('PATCH', `/activities/${id}`, fields),
  )

export const useDeleteActivity = () =>
  useRemove('activities', (id) => request('DELETE', `/activities/${id}`))
